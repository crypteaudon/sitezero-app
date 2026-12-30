import "server-only";
import { config } from "./config";
import { INDUSTRY_PROFILES } from "./industries";
import { sendCustomerMessage } from "./messages";
import { callTool } from "./research/claude";
import { db, getSiteForDashboard, updateSite } from "./sites";
import type { Site } from "./types";

/**
 * AI visibility report: asks ChatGPT, Gemini and Perplexity the questions a homeowner would ask
 * ("best landscaping company in Atlanta, GA") and records whether each answer names the business,
 * who it names instead and which sites it leans on. Site + AI gets one a month; other plans get a
 * one-time teaser. Only derived facts are shown to owners, never the assistants' answer text.
 */

export type EngineId = "chatgpt" | "gemini" | "perplexity";
export const ENGINE_NAMES: Record<EngineId, string> = { chatgpt: "ChatGPT", gemini: "Gemini", perplexity: "Perplexity" };

export interface Answer {
  engine: EngineId;
  prompt: number;
  ok: boolean;
  mentioned: boolean;
  /** 1-based place among the businesses the answer recommends */
  position: number | null;
  businesses: string[];
  sources: string[];
  error?: string;
}

export interface ReportSummary {
  mentioned: number;
  total: number;
  byEngine: { engine: EngineId; mentioned: number; total: number }[];
  competitors: { name: string; count: number }[];
  sources: { domain: string; count: number }[];
  tips: string[];
}

export interface AiReport {
  id: string;
  kind: "full" | "teaser";
  status: "running" | "done" | "failed";
  prompts: string[];
  answers: Answer[];
  summary: ReportSummary | null;
  createdAt: string;
  finishedAt: string | null;
}

export function enginesReady(): EngineId[] {
  return [config.openaiKey && "chatgpt", config.geminiKey && "gemini", config.perplexityKey && "perplexity"].filter(Boolean) as EngineId[];
}

// ---- Questions -------------------------------------------------------------------------

export function reportPrompts(site: Site, kind: "full" | "teaser"): string[] {
  const trade = `${INDUSTRY_PROFILES[site.industry].label.toLowerCase()} company`;
  const place = [site.business.city, site.business.region].filter(Boolean).join(", ");
  const service = (site.content.services?.[0] ?? INDUSTRY_PROFILES[site.industry].defaultServices[0])?.title.toLowerCase() ?? trade;
  const all = [
    `What are the best ${trade.replace(/company$/, "companies")} in ${place}?`,
    `I need a ${trade} near ${place}. Who do you recommend?`,
    `Who should I call for ${service} in ${place}?`,
    `Who is the most trusted ${trade} in ${place}?`,
    `Top-rated ${trade.replace(/company$/, "companies")} in ${place} with good reviews`,
  ];
  return kind === "teaser" ? all.slice(0, 3) : all;
}

// ---- Assistants ----------------------------------------------------------------------------

interface Raw {
  text: string;
  sources: string[];
}

const TIMEOUT = 90_000;

async function askChatGpt(q: string): Promise<Raw> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${config.openaiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ model: config.openaiSearchModel, web_search_options: {}, messages: [{ role: "user", content: q }] }),
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`ChatGPT ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string; annotations?: { type: string; url_citation?: { url: string } }[] } }[] };
  const m = data.choices?.[0]?.message;
  return { text: m?.content ?? "", sources: (m?.annotations ?? []).flatMap((a) => (a.url_citation?.url ? [a.url_citation.url] : [])) };
}

async function askGemini(q: string): Promise<Raw> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": config.geminiKey, "content-type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: q }] }], tools: [{ google_search: {} }] }),
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] } }[];
  };
  const c = data.candidates?.[0];
  return {
    text: (c?.content?.parts ?? []).map((p) => p.text ?? "").join(""),
    // Gemini's source links are redirect URLs; the title holds the site's domain.
    sources: (c?.groundingMetadata?.groundingChunks ?? []).flatMap((g) => (g.web?.title ? [g.web.title] : g.web?.uri ? [g.web.uri] : [])),
  };
}

async function askPerplexity(q: string): Promise<Raw> {
  const res = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${config.perplexityKey}`, "content-type": "application/json" },
    body: JSON.stringify({ model: config.perplexityModel, messages: [{ role: "user", content: q }] }),
    signal: AbortSignal.timeout(TIMEOUT),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Perplexity ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; citations?: string[]; search_results?: { url?: string }[] };
  return {
    text: data.choices?.[0]?.message?.content ?? "",
    sources: data.search_results?.flatMap((r) => (r.url ? [r.url] : [])) ?? data.citations ?? [],
  };
}

const ASK: Record<EngineId, (q: string) => Promise<Raw>> = { chatgpt: askChatGpt, gemini: askGemini, perplexity: askPerplexity };

// ---- Reading the answers ------------------------------------------------------------------------

export function domainOf(s: string): string {
  try {
    return new URL(s.includes("://") ? s : `https://${s}`).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return s.toLowerCase();
  }
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(llc|inc|co|corp|company|the|ltd)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Plain name match, used when Claude can't read an answer. */
function nameIn(text: string, name: string): boolean {
  const n = norm(name);
  return n.length > 2 && norm(text).includes(n);
}

const READ_TOOL = {
  name: "record_answer",
  description: "Record which businesses an assistant's answer recommends, in the order given, and whether the target business is one of them.",
  input_schema: {
    type: "object",
    properties: {
      businesses: { type: "array", items: { type: "string" }, description: "Business names the answer recommends or lists, in order. Leave out directories such as Yelp or Angi." },
      mentioned: { type: "boolean", description: "True if the answer names the target business (allow small differences in spelling or a missing LLC/Inc)." },
      position: { type: ["integer", "null"], description: "The target business's 1-based place in businesses, or null." },
    },
    required: ["businesses", "mentioned", "position"],
  },
};

async function readAnswer(site: Site, raw: Raw): Promise<Pick<Answer, "mentioned" | "position" | "businesses">> {
  const out = (await callTool({
    system: "You read answers from AI assistants about local businesses and record facts from them. Record only what the answer says.",
    user: `Target business: ${site.business.name}${site.business.phone ? `, phone ${site.business.phone}` : ""}${site.customDomain ? `, website ${site.customDomain}` : ""}.\n\nAnswer:\n${raw.text.slice(0, 8000)}`,
    tool: READ_TOOL,
    maxTokens: 800,
    timeoutMs: 40_000,
  })) as { businesses?: unknown; mentioned?: unknown; position?: unknown } | null;
  const businesses = Array.isArray(out?.businesses) ? out.businesses.filter((b): b is string => typeof b === "string").map((b) => b.trim().slice(0, 100)).filter(Boolean).slice(0, 15) : [];
  const byDomain = Boolean(site.customDomain && raw.sources.some((s) => domainOf(s) === domainOf(site.customDomain!)));
  if (!out) {
    const mentioned = nameIn(raw.text, site.business.name) || byDomain;
    return { mentioned, position: null, businesses };
  }
  const mentioned = out.mentioned === true || byDomain;
  const position = mentioned && typeof out.position === "number" && out.position > 0 ? Math.round(out.position) : null;
  return { mentioned, position, businesses };
}

// ---- Summary and tips -----------------------------------------------------------------------------

/** Directories and review sites worth being listed on, by domain. */
const LISTINGS: Record<string, string> = {
  "yelp.com": "Yelp",
  "angi.com": "Angi",
  "angieslist.com": "Angi",
  "homeadvisor.com": "HomeAdvisor",
  "thumbtack.com": "Thumbtack",
  "bbb.org": "the Better Business Bureau",
  "nextdoor.com": "Nextdoor",
  "houzz.com": "Houzz",
  "facebook.com": "Facebook",
  "porch.com": "Porch",
  "expertise.com": "Expertise.com",
  "threebestrated.com": "Three Best Rated",
  "google.com": "Google",
};

function summarize(site: Site, answers: Answer[]): ReportSummary {
  const ok = answers.filter((a) => a.ok);
  const engines = [...new Set(answers.map((a) => a.engine))];
  const own = norm(site.business.name);
  const comp = new Map<string, { name: string; count: number }>();
  for (const a of ok)
    for (const b of new Set(a.businesses.map((x) => x.trim()))) {
      const key = norm(b);
      if (!key || key === own || own.includes(key) || key.includes(own)) continue;
      const cur = comp.get(key) ?? { name: b, count: 0 };
      cur.count++;
      comp.set(key, cur);
    }
  const src = new Map<string, number>();
  for (const a of ok) for (const d of new Set(a.sources.map(domainOf))) src.set(d, (src.get(d) ?? 0) + 1);
  const sources = [...src].map(([domain, count]) => ({ domain, count })).sort((a, b) => b.count - a.count).slice(0, 8);

  const mentioned = ok.filter((a) => a.mentioned).length;
  const tips: string[] = [];
  if (!site.customDomain)
    tips.push("Connect your own domain. While your site is on its SiteZero address it stays out of search, so these assistants can't read it.");
  const listings = sources.map((s) => LISTINGS[s.domain]).filter((x, i, arr): x is string => Boolean(x) && arr.indexOf(x) === i && x !== "Google").slice(0, 3);
  if (listings.length)
    tips.push(`These assistants leaned on ${listings.join(", ").replace(/, ([^,]*)$/, " and $1")}. Make sure you're listed there with the same business name, phone and address as your Google profile.`);
  if ((site.business.reviewCount ?? 0) < 25) tips.push("Keep asking happy customers for Google reviews. Assistants often recommend businesses with plenty of recent reviews.");
  if (!site.content.about) tips.push("Fill in the About section on your site, including the towns you serve, so assistants can tell what you do and where.");
  if (mentioned === ok.length && ok.length) tips.unshift("Every answer named you. Keep your reviews and listings up to date to hold your place.");

  return {
    mentioned,
    total: ok.length,
    byEngine: engines.map((e) => ({ engine: e, mentioned: ok.filter((a) => a.engine === e && a.mentioned).length, total: ok.filter((a) => a.engine === e).length })),
    competitors: [...comp.values()].sort((a, b) => b.count - a.count).slice(0, 6),
    sources,
    tips: tips.slice(0, 4),
  };
}

// ---- Running and reading reports -------------------------------------------------------------------

function toReport(r: Record<string, unknown>): AiReport {
  return {
    id: r.id as string,
    kind: r.kind as AiReport["kind"],
    status: r.status as AiReport["status"],
    prompts: (r.prompts as string[]) ?? [],
    answers: (r.answers as Answer[]) ?? [],
    summary: (r.summary as ReportSummary | null) ?? null,
    createdAt: r.created_at as string,
    finishedAt: (r.finished_at as string | null) ?? null,
  };
}

export async function reportsFor(siteId: string, limit = 12): Promise<AiReport[]> {
  const { data } = await db().from("ai_reports").select("*").eq("site_id", siteId).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []).map(toReport);
}

const monthName = (d = new Date()) => d.toLocaleDateString("en-US", { month: "long", timeZone: "America/New_York" });

/**
 * Runs a report for one site and saves it. Tells the owner in their inbox when `notify` is set.
 * Throws if no assistant key is set or a report is already running for the site.
 */
export async function runReport(siteId: string, kind: "full" | "teaser", opts: { notify: boolean; by: string }): Promise<AiReport> {
  const engines = enginesReady();
  if (!engines.length) throw new Error("No AI assistant keys are set yet (OPENAI_API_KEY, GEMINI_API_KEY, PERPLEXITY_API_KEY).");
  const site = await getSiteForDashboard(siteId);
  if (!site) throw new Error("Site not found");
  const { data: running } = await db().from("ai_reports").select("id").eq("site_id", siteId).eq("status", "running").gte("created_at", new Date(Date.now() - 15 * 60_000).toISOString()).limit(1);
  if (running?.length) throw new Error("A report is already running for this site.");

  const prompts = reportPrompts(site, kind);
  const { data: row, error } = await db().from("ai_reports").insert({ site_id: siteId, kind, prompts }).select("*").single();
  if (error || !row) throw new Error(error?.message ?? "Couldn't start the report");

  const jobs = engines.flatMap((engine) => prompts.map((q, prompt) => ({ engine, prompt, q })));
  const answers: Answer[] = await Promise.all(
    jobs.map(async ({ engine, prompt, q }): Promise<Answer> => {
      try {
        const raw = await ASK[engine](q);
        if (!raw.text.trim()) throw new Error("Empty answer");
        const read = await readAnswer(site, raw);
        return { engine, prompt, ok: true, ...read, sources: [...new Set(raw.sources)].slice(0, 12) };
      } catch (e) {
        return { engine, prompt, ok: false, mentioned: false, position: null, businesses: [], sources: [], error: e instanceof Error ? e.message.slice(0, 300) : "failed" };
      }
    }),
  );

  const okCount = answers.filter((a) => a.ok).length;
  const summary = okCount ? summarize(site, answers) : null;
  const status = okCount ? "done" : "failed";
  const { data: saved } = await db()
    .from("ai_reports")
    .update({ status, answers, summary, finished_at: new Date().toISOString(), error: okCount ? null : answers[0]?.error ?? "Every question failed" })
    .eq("id", row.id)
    .select("*")
    .single();

  if (status === "done" && kind === "full" && !site.content.ai?.firstReportAt) {
    await updateSite(site.id, { content: { ai: { ...site.content.ai, firstReportAt: new Date().toISOString() } } });
  }
  if (status === "done" && opts.notify && summary) {
    const trade = INDUSTRY_PROFILES[site.industry].label.toLowerCase();
    const place = site.business.city || "your area";
    await sendCustomerMessage({
      title: kind === "full" ? `Your ${monthName()} AI visibility report is ready` : "How AI assistants answer for your business",
      body:
        kind === "full"
          ? `We asked ChatGPT, Gemini and Perplexity the questions a homeowner in ${place} would ask about ${trade}. They named you in ${summary.mentioned} of ${summary.total} answers.\n\nSee who they recommend, the sites they rely on and what can help on your Visibility page.`
          : `More homeowners now ask AI assistants who to hire. We asked ChatGPT, Gemini and Perplexity about ${trade} in ${place}, and they named you in ${summary.mentioned} of ${summary.total} answers.\n\nSee the results on your Visibility page.`,
      linkUrl: "/dashboard/visibility",
      linkLabel: "See your report",
      audience: { plans: [], trades: [], states: [], site: site.slug },
      sentBy: opts.by,
    }).catch((e) => console.error("ai report message:", e));
  }
  return toReport(saved ?? row);
}

/** Sites due a report: Site + AI monthly, other live plans a one-time teaser once they've been a customer a week. */
export async function dueReports(limit: number): Promise<{ siteId: string; kind: "full" | "teaser" }[]> {
  const { data: sites } = await db().from("sites").select("id,slug,plan,created_at").eq("status", "active").not("plan", "is", null).neq("source", "demo");
  if (!sites?.length) return [];
  const [{ data: reports }, { data: claims }] = await Promise.all([
    db().from("ai_reports").select("site_id,kind,status,created_at").in("site_id", sites.map((s) => s.id)).order("created_at", { ascending: false }),
    db().from("claim_intents").select("site_slug,fulfilled_at").not("fulfilled_at", "is", null),
  ]);
  const now = Date.now();
  const DAY = 86_400_000;
  const due: { siteId: string; kind: "full" | "teaser" }[] = [];
  for (const s of sites) {
    const mine = (reports ?? []).filter((r) => r.site_id === s.id);
    const recent = (ms: number) => (r: { created_at: string }) => Date.parse(r.created_at) > now - ms;
    if (mine.some((r) => r.status === "running" && recent(15 * 60_000)(r))) continue;
    // A report that failed (no answers at all) waits a day before trying again.
    if (mine.some((r) => r.status === "failed" && recent(DAY)(r))) continue;
    if (s.plan === "ai") {
      const last = mine.find((r) => r.kind === "full" && r.status === "done");
      if (!last || Date.parse(last.created_at) < now - 30 * DAY) due.push({ siteId: s.id, kind: "full" });
    } else if (!mine.some((r) => r.kind === "teaser" && r.status === "done")) {
      const since = (claims ?? []).filter((c) => c.site_slug === s.slug).map((c) => Date.parse(c.fulfilled_at)).sort()[0] ?? Date.parse(s.created_at);
      if (since < now - 7 * DAY) due.push({ siteId: s.id, kind: "teaser" });
    }
    if (due.length >= limit) break;
  }
  return due;
}
