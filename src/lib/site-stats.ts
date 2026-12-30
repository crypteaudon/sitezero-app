import "server-only";
import { createHash } from "node:crypto";
import { db } from "./sites";
import { hasSupabase } from "./config";

/**
 * Visits and clicks on customer sites, counted without cookies: a visitor is a hash of IP,
 * browser, site and the day (with a server secret), so the same person counts once a day and
 * nobody can be followed across days or sites. Requests from the site's form come from site_leads.
 */
export const EVENT_KINDS = ["visit", "call", "text", "email", "directions", "quote", "booking"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|monitor|curl|wget|python|go-http|vercel/i;

export function sourceOf(referrer: string | null | undefined, ownHost: string): string {
  if (!referrer) return "direct";
  let host = "";
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (!host || host === ownHost.replace(/^www\./, "")) return "direct";
  if (/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai)$/.test(host)) return "ai";
  if (/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org)$/.test(host)) return "search";
  if (/(^|\.)(facebook\.com|fb\.com|instagram\.com|nextdoor\.com|x\.com|t\.co|tiktok\.com|linkedin\.com)$/.test(host)) return "social";
  if (/(^|\.)(yelp\.com|angi\.com|homeadvisor\.com|thumbtack\.com|bbb\.org)$/.test(host)) return "directories";
  return "other";
}

export async function recordEvent(e: {
  siteId: string;
  kind: EventKind;
  path: string | null;
  referrer: string | null;
  host: string;
  ip: string;
  ua: string;
}): Promise<"saved" | "skipped"> {
  if (!hasSupabase() || !e.ua || BOT.test(e.ua)) return "skipped";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256").update(`${process.env.SESSION_SECRET ?? "sz"}|${e.ip}|${e.ua}|${e.siteId}|${day}`).digest("base64url").slice(0, 22);
  // A visit counts once a day per visitor; a click once per 20 seconds (double taps).
  const since = e.kind === "visit" ? `${day}T00:00:00Z` : new Date(Date.now() - 20_000).toISOString();
  const { count } = await db().from("site_events").select("id", { count: "exact", head: true }).eq("site_id", e.siteId).eq("visitor", visitor).eq("kind", e.kind).gte("created_at", since);
  if (count) return "skipped";
  const device = /mobile|iphone|android/i.test(e.ua) ? "phone" : "computer";
  const { error } = await db()
    .from("site_events")
    .insert({ site_id: e.siteId, kind: e.kind, path: e.path?.slice(0, 200) ?? null, source: e.kind === "visit" ? sourceOf(e.referrer, e.host) : null, device, visitor });
  if (error) console.error("recordEvent:", error.message);
  return "saved";
}

export interface SiteStats {
  days: number;
  visits: number;
  visitsBefore: number;
  calls: number;
  callsBefore: number;
  requests: number;
  requestsBefore: number;
  texts: number;
  directions: number;
  bookings: number;
  quoteClicks: number;
  daily: { day: string; visits: number; actions: number }[];
  sources: { source: string; visits: number }[];
  phoneShare: number | null;
}

/** The last `days` days, with the `days` before them for comparison. */
export async function siteStats(siteId: string, days = 30): Promise<SiteStats | null> {
  if (!hasSupabase()) return null;
  const now = Date.now();
  const from = new Date(now - 2 * days * 86400_000).toISOString();
  const cut = now - days * 86400_000;
  const [{ data: events }, { data: leads }] = await Promise.all([
    db().from("site_events").select("kind,source,device,created_at").eq("site_id", siteId).gte("created_at", from).limit(50000),
    db().from("site_leads").select("created_at").eq("site_id", siteId).gte("created_at", from).limit(5000),
  ]);
  const ev = events ?? [];
  const recent = ev.filter((e) => Date.parse(e.created_at as string) >= cut);
  const older = ev.filter((e) => Date.parse(e.created_at as string) < cut);
  const count = (list: typeof ev, k: string) => list.filter((e) => e.kind === k).length;
  const reqRecent = (leads ?? []).filter((l) => Date.parse(l.created_at as string) >= cut).length;
  const reqOlder = (leads ?? []).length - reqRecent;
  const daily: SiteStats["daily"] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400_000).toISOString().slice(0, 10);
    const dayEv = recent.filter((e) => (e.created_at as string).slice(0, 10) === d);
    daily.push({ day: d, visits: dayEv.filter((e) => e.kind === "visit").length, actions: dayEv.filter((e) => e.kind !== "visit").length });
  }
  const visitsRecent = recent.filter((e) => e.kind === "visit");
  const bySource = new Map<string, number>();
  for (const v of visitsRecent) bySource.set((v.source as string) ?? "direct", (bySource.get((v.source as string) ?? "direct") ?? 0) + 1);
  return {
    days,
    visits: visitsRecent.length,
    visitsBefore: count(older, "visit"),
    calls: count(recent, "call"),
    callsBefore: count(older, "call"),
    requests: reqRecent,
    requestsBefore: reqOlder,
    texts: count(recent, "text"),
    directions: count(recent, "directions"),
    bookings: count(recent, "booking"),
    quoteClicks: count(recent, "quote"),
    daily,
    sources: [...bySource].map(([source, visits]) => ({ source, visits })).sort((a, b) => b.visits - a.visits),
    phoneShare: visitsRecent.length ? Math.round((visitsRecent.filter((v) => v.device === "phone").length / visitsRecent.length) * 100) : null,
  };
}
