import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { db } from "./sites";
import { sendEmail, teamEmail } from "./email";
import { signToken, verifyToken } from "./session";
import type { Site } from "./types";

// ---------------------------------------------------------------------------
// Who may use the admin panel. Sign-in is a one-time link emailed to one of these addresses.
// ---------------------------------------------------------------------------

export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "donald@mysitezero.com,donjayhawkins@gmail.com")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const COOKIE = "sz_admin";
const DAYS = 7;

export const isAdminEmail = (email: string) => ADMIN_EMAILS.includes(email.trim().toLowerCase());

/** The one-time sign-in link token: good for 15 minutes. */
export function adminLinkToken(email: string): string {
  return signToken({ p: "admin-link", email: email.toLowerCase(), exp: Math.floor(Date.now() / 1000) + 15 * 60 });
}

export function readAdminLinkToken(token: string | undefined): string | null {
  const t = verifyToken<{ p: string; exp: number; email: string }>(token, "admin-link");
  return t && isAdminEmail(t.email) ? t.email : null;
}

/** Signed-in admin's email, or null. Reads cookies, so only in dynamic code. */
export async function getAdmin(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  // The expiry check reads the clock, so it must run per request, not in a prerender.
  await io();
  const t = verifyToken<{ p: string; exp: number; email: string }>(token, "admin");
  return t && isAdminEmail(t.email) ? t.email : null;
}

export async function startAdmin(email: string): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + DAYS * 86400;
  (await cookies()).set(COOKIE, signToken({ p: "admin", email, exp }), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function endAdmin(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

// ---------------------------------------------------------------------------
// Team to-do queue and activity log
// ---------------------------------------------------------------------------

export type TaskKind =
  | "link_account"
  | "setup_dfy"
  | "domain_help"
  | "domain_failed"
  | "domain_mismatch"
  | "texting_start"
  | "texting_submit"
  | "addon";

export const TASK_LABEL: Record<TaskKind | "message", string> = {
  link_account: "Link account",
  setup_dfy: "Done-for-you setup",
  domain_help: "Connect domain",
  domain_failed: "Domain failed",
  domain_mismatch: "Domain payment",
  texting_start: "Add phone number",
  texting_submit: "Submit texting",
  addon: "Add-on",
  message: "Message",
};

/** Logs something that happened. `actor` is "system" or the admin's email. Never throws. */
export async function logEvent(e: { site?: Pick<Site, "id" | "slug"> | null; kind: string; summary: string; actor?: string; data?: unknown }): Promise<void> {
  const { error } = await db()
    .from("admin_events")
    .insert({ site_id: e.site?.id ?? null, site_slug: e.site?.slug ?? null, kind: e.kind, summary: e.summary, actor: e.actor ?? "system", data: e.data ?? null });
  if (error) console.error("admin_events insert:", error.message);
}

/**
 * Tells the team: emails the team inbox and, unless `task` is false, adds an item to the admin
 * to-do queue. Never throws.
 */
export async function notifyTeam(n: { kind: TaskKind | "info"; title: string; lines: string[]; site?: Pick<Site, "id" | "slug"> | null }): Promise<void> {
  if (n.kind !== "info") {
    const { error } = await db()
      .from("admin_tasks")
      .insert({ kind: n.kind, title: n.title, detail: n.lines.join("\n"), site_id: n.site?.id ?? null, site_slug: n.site?.slug ?? null });
    if (error) console.error("admin_tasks insert:", error.message);
  } else {
    await logEvent({ site: n.site, kind: "notice", summary: n.title, data: { lines: n.lines } });
  }
  await sendEmail(teamEmail(n.title, n.lines)).catch((e) => console.error("team email:", e));
}

// ---------------------------------------------------------------------------
// Reads for the panel
// ---------------------------------------------------------------------------

export interface QueueItem {
  id: string;
  source: "task" | "message";
  kind: TaskKind | "message";
  title: string;
  detail: string;
  siteSlug: string | null;
  email?: string;
  createdAt: string;
  doneAt: string | null;
  doneBy: string | null;
}

const slugFromMessage = (m: string) => /Site: ([a-z0-9-]+)/.exec(m)?.[1] ?? null;

interface TaskRow {
  id: string;
  kind: TaskKind;
  title: string;
  detail: string;
  site_slug: string | null;
  created_at: string;
  done_at: string | null;
  done_by: string | null;
}
interface MessageRow {
  id: string;
  name: string;
  email: string;
  business: string | null;
  topic: string;
  message: string;
  created_at: string;
  handled_at: string | null;
  handled_by: string | null;
}

const fromTask = (t: TaskRow): QueueItem => ({
  id: t.id,
  source: "task",
  kind: t.kind,
  title: t.title,
  detail: t.detail,
  siteSlug: t.site_slug,
  createdAt: t.created_at,
  doneAt: t.done_at,
  doneBy: t.done_by,
});

const fromMessage = (m: MessageRow): QueueItem => ({
  id: m.id,
  source: "message",
  kind: "message",
  title: `${m.topic}: ${m.business ?? m.name}`,
  detail: m.message,
  siteSlug: slugFromMessage(m.message),
  email: m.email.endsWith(".invalid") ? undefined : m.email,
  createdAt: m.created_at,
  doneAt: m.handled_at,
  doneBy: m.handled_by,
});

/** Open items, oldest first, and the last 20 finished. */
export async function loadQueue(): Promise<{ open: QueueItem[]; done: QueueItem[] }> {
  const [openT, openM, doneT, doneM] = await Promise.all([
    db().from("admin_tasks").select("*").eq("status", "open").order("created_at").limit(200),
    db().from("contact_messages").select("*").is("handled_at", null).order("created_at").limit(200),
    db().from("admin_tasks").select("*").eq("status", "done").order("done_at", { ascending: false }).limit(20),
    db().from("contact_messages").select("*").not("handled_at", "is", null).order("handled_at", { ascending: false }).limit(20),
  ]);
  const open = [...((openT.data ?? []) as TaskRow[]).map(fromTask), ...((openM.data ?? []) as MessageRow[]).map(fromMessage)].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const done = [...((doneT.data ?? []) as TaskRow[]).map(fromTask), ...((doneM.data ?? []) as MessageRow[]).map(fromMessage)]
    .sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""))
    .slice(0, 20);
  return { open, done };
}

export async function openTaskCount(): Promise<number> {
  const [t, m] = await Promise.all([
    db().from("admin_tasks").select("id", { count: "exact", head: true }).eq("status", "open"),
    db().from("contact_messages").select("id", { count: "exact", head: true }).is("handled_at", null),
  ]);
  return (t.count ?? 0) + (m.count ?? 0);
}

export interface SiteListRow {
  id: string;
  slug: string;
  status: string;
  plan: string | null;
  industry: string;
  name: string;
  city: string | null;
  ownerEmail: string | null;
  customDomain: string | null;
  texting: string | null;
  ghlLocationId: string | null;
  createdAt: string;
  removed: boolean;
}

export async function listSites(f: { q?: string; status?: string }): Promise<SiteListRow[]> {
  let query = db()
    .from("sites")
    .select("id,slug,status,plan,industry,business,owner_email,custom_domain,content->texting,content->removedAt,ghl_location_id,created_at")
    .neq("source", "demo")
    .order("created_at", { ascending: false })
    .limit(500);
  if (f.status && ["preview", "active", "cancelled"].includes(f.status)) query = query.eq("status", f.status);
  const q = f.q?.trim().replace(/[%,()]/g, "");
  if (q) query = query.or(`slug.ilike.%${q}%,owner_email.ilike.%${q}%,custom_domain.ilike.%${q}%,business->>name.ilike.%${q}%,business->>city.ilike.%${q}%`);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase: ${error.message}`);
  return (data ?? []).map((r: Record<string, unknown>) => {
    const b = (r.business ?? {}) as { name?: string; city?: string };
    const t = r.texting as { status?: string } | null;
    return {
      id: r.id as string,
      slug: r.slug as string,
      status: r.status as string,
      plan: (r.plan as string | null) ?? null,
      industry: r.industry as string,
      name: b.name ?? (r.slug as string),
      city: b.city ?? null,
      ownerEmail: (r.owner_email as string | null) ?? null,
      customDomain: (r.custom_domain as string | null) ?? null,
      texting: t?.status ?? null,
      ghlLocationId: (r.ghl_location_id as string | null) ?? null,
      createdAt: r.created_at as string,
      removed: Boolean(r.removedAt),
    };
  });
}

export interface AdminSite {
  id: string;
  slug: string;
  status: string;
  plan: string | null;
  industry: string;
  source: string;
  ownerEmail: string | null;
  customDomain: string | null;
  ghlLocationId: string | null;
  claimToken: string | null;
  previewExpiresAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  business: Site["business"];
  content: Site["content"];
}

export async function getAdminSite(slug: string): Promise<AdminSite | null> {
  const { data } = await db()
    .from("sites")
    .select("id,slug,status,plan,industry,source,owner_email,custom_domain,ghl_location_id,claim_token,preview_expires_at,created_at,updated_at,business,content")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    slug: data.slug,
    status: data.status,
    plan: data.plan,
    industry: data.industry,
    source: data.source,
    ownerEmail: data.owner_email,
    customDomain: data.custom_domain,
    ghlLocationId: data.ghl_location_id,
    claimToken: data.claim_token,
    previewExpiresAt: data.preview_expires_at,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    business: data.business,
    content: data.content ?? {},
  };
}

export interface TimelineEntry {
  at: string;
  label: string;
  detail?: string;
  actor?: string;
  tone: "system" | "owner" | "team" | "money";
}

/** Everything known about a site, newest first, pieced together from every table. */
export async function siteTimeline(site: AdminSite): Promise<TimelineEntry[]> {
  const email = site.ownerEmail;
  const [sends, claims, events, tasks, texting, messages] = await Promise.all([
    db().from("outreach_sends").select("email,campaign_id,status,stop_reason,error,created_at,stopped_at").eq("site_slug", site.slug),
    db().from("claim_intents").select("plan,period,email,done_for_you,created_at,fulfilled_at").eq("site_slug", site.slug),
    db().from("admin_events").select("kind,summary,actor,created_at").eq("site_id", site.id),
    db().from("admin_tasks").select("title,created_at,done_at,done_by").eq("site_id", site.id),
    db().from("texting_registrations").select("submitted_at").eq("site_id", site.id).maybeSingle(),
    email ? db().from("contact_messages").select("topic,message,created_at").ilike("email", email) : Promise.resolve({ data: [] }),
  ]);
  const out: TimelineEntry[] = [{ at: site.createdAt, label: site.source === "outbound" ? "Preview built for outreach" : "Preview built", tone: "system" }];

  for (const s of sends.data ?? []) {
    out.push({ at: s.created_at, label: `Preview email queued to ${s.email}`, detail: s.error ? `Error: ${s.error}` : undefined, tone: "system" });
    if (s.stopped_at) out.push({ at: s.stopped_at, label: "Preview emails stopped", detail: s.stop_reason ?? undefined, tone: "system" });
  }
  for (const c of claims.data ?? []) {
    out.push({ at: c.created_at, label: `Chose ${c.plan} (${c.period}) at checkout`, detail: `${c.email}${c.done_for_you ? " · done-for-you setup" : ""}`, tone: "owner" });
    if (c.fulfilled_at) out.push({ at: c.fulfilled_at, label: "Paid — site went live", tone: "money" });
  }
  for (const e of events.data ?? []) out.push({ at: e.created_at, label: e.summary, actor: e.actor === "system" ? undefined : e.actor, tone: e.actor === "system" ? "system" : "team" });
  for (const t of tasks.data ?? []) {
    out.push({ at: t.created_at, label: `To-do: ${t.title}`, tone: "team" });
    if (t.done_at) out.push({ at: t.done_at, label: `Done: ${t.title}`, actor: t.done_by ?? undefined, tone: "team" });
  }
  for (const m of messages.data ?? []) out.push({ at: m.created_at, label: `Owner sent: ${m.topic}`, detail: m.message.slice(0, 300), tone: "owner" });
  if (texting.data?.submitted_at) out.push({ at: texting.data.submitted_at, label: "Sent texting registration details", tone: "owner" });

  const c = site.content;
  if (c.domainHelpAt) out.push({ at: c.domainHelpAt, label: "Asked us to connect their domain", tone: "owner" });
  if (c.domainPurchase) {
    out.push({ at: c.domainPurchase.startedAt, label: `Started buying ${c.domainPurchase.domain} ($${c.domainPurchase.price})`, tone: "money" });
    if (c.domainPurchase.registeredAt) out.push({ at: c.domainPurchase.registeredAt, label: `Registered ${c.domainPurchase.domain}`, tone: "system" });
  }
  if (c.domainConnectedAt) out.push({ at: c.domainConnectedAt, label: `Domain connected${site.customDomain ? `: ${site.customDomain}` : ""}`, tone: "system" });
  if (c.texting) out.push({ at: c.texting.updatedAt, label: `Texting status: ${c.texting.status.replace("_", " ")}`, detail: c.texting.note, tone: "system" });
  if (c.removedAt) out.push({ at: c.removedAt, label: "Owner removed the preview", tone: "owner" });

  return out.filter((e) => e.at).sort((a, b) => b.at.localeCompare(a.at));
}

export interface ActivityRow {
  id: string;
  siteSlug: string | null;
  kind: string;
  summary: string;
  actor: string;
  createdAt: string;
}

export async function loadActivity(f: { team?: boolean }): Promise<ActivityRow[]> {
  let q = db().from("admin_events").select("id,site_slug,kind,summary,actor,created_at").order("created_at", { ascending: false }).limit(300);
  if (f.team) q = q.neq("actor", "system");
  const { data } = await q;
  return (data ?? []).map((r) => ({ id: r.id, siteSlug: r.site_slug, kind: r.kind, summary: r.summary, actor: r.actor, createdAt: r.created_at }));
}

// ---------------------------------------------------------------------------
// Overview, leads, outreach, claims, search, settings
// ---------------------------------------------------------------------------

const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

export interface Overview {
  live: number;
  previews: number;
  openTodos: number;
  urgentTodos: number;
  claims7d: number;
  paid30d: number;
  outreach7d: number;
  leads7d: number;
  mrr: number;
  byPlan: Record<string, number>;
}

const PLAN_PRICE: Record<string, number> = { site: 47, leads: 97, ai: 247 };

export async function loadOverview(): Promise<Overview> {
  const d7 = new Date(Date.now() - 7 * 86400_000).toISOString();
  const d30 = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [live, previews, openTodos, urgentTodos, messages, claims7d, paid30d, outreach7d, leads7d, plans] = await Promise.all([
    count(db().from("sites").select("id", { count: "exact", head: true }).eq("status", "active")),
    count(db().from("sites").select("id", { count: "exact", head: true }).eq("status", "preview").neq("source", "demo")),
    count(db().from("admin_tasks").select("id", { count: "exact", head: true }).eq("status", "open")),
    count(db().from("admin_tasks").select("id", { count: "exact", head: true }).eq("status", "open").in("kind", ["domain_failed", "domain_mismatch", "link_account"])),
    count(db().from("contact_messages").select("id", { count: "exact", head: true }).is("handled_at", null)),
    count(db().from("claim_intents").select("id", { count: "exact", head: true }).gte("created_at", d7)),
    count(db().from("claim_intents").select("id", { count: "exact", head: true }).gte("fulfilled_at", d30)),
    count(db().from("outreach_sends").select("id", { count: "exact", head: true }).gte("created_at", d7)),
    count(db().from("sitezero_leads").select("id", { count: "exact", head: true }).gte("created_at", d7)),
    db().from("sites").select("plan").eq("status", "active"),
  ]);
  const byPlan: Record<string, number> = {};
  for (const r of plans.data ?? []) if (r.plan) byPlan[r.plan] = (byPlan[r.plan] ?? 0) + 1;
  const mrr = Object.entries(byPlan).reduce((s, [p, n]) => s + (PLAN_PRICE[p] ?? 0) * n, 0);
  return { live, previews, openTodos: openTodos + messages, urgentTodos, claims7d, paid30d, outreach7d, leads7d, mrr, byPlan };
}

export interface LeadRow {
  id: string;
  name: string;
  category: string | null;
  address: string | null;
  phone: string | null;
  rating: string | null;
  reviews: number | null;
  ownerName: string | null;
  ownerEmail: string | null;
  emailSource: string | null;
  website: string | null;
  mode: string | null;
  auditScore: number | null;
  designScore: number | null;
  auditLabel: string | null;
  previewUrl: string | null;
  queued: boolean;
  error: string | null;
  siteSlug: string | null;
  createdAt: string;
  city: string | null;
  state: string | null;
  /** The trade it was found under (the search), falling back to its Google category. */
  trade: string | null;
}

export const LEAD_SORTS = ["newest", "audit", "design", "city", "state", "trade"] as const;
export type LeadSort = (typeof LEAD_SORTS)[number];

/** "123 Main St, Buford, GA 30518" → Buford, GA. Service-area businesses often have no address. */
function cityState(address: string | null): { city: string | null; state: string | null } {
  if (!address) return { city: null, state: null };
  const m = address.match(/,\s*([^,]+?),\s*([A-Z]{2})(?:\s+\d{5}(?:-\d{4})?)?\s*(?:,\s*(?:USA|United States))?\s*$/);
  return m ? { city: m[1]!.trim(), state: m[2]! } : { city: null, state: null };
}

/**
 * Leads for the admin list. Reads every match (in pages of 1,000) so sorting covers all of them,
 * then sorts and returns one page. Empty values always sort last.
 */
export async function listLeads(f: { q?: string; mode?: string; email?: string; sort?: string; dir?: string; page?: number; perPage?: number }): Promise<{ rows: LeadRow[]; total: number; withEmail: number }> {
  const all: Record<string, any>[] = [];
  for (let from = 0; from < 10000; from += 1000) {
    let query = db()
      .from("sitezero_leads")
      .select("id,business_name,category,address,phone_number,rating,reviews_count,owner_first_name,owner_email,email_source,website_url,mode,audit_score,audit_label,design_score,deployed_url,email_queued,error_message,build_error,place_id,created_at,search_query")
      .order("created_at", { ascending: false })
      .range(from, from + 999);
    if (f.mode === "website" || f.mode === "no_website") query = query.eq("mode", f.mode);
    if (f.email === "yes") query = query.not("owner_email", "is", null);
    if (f.email === "no") query = query.is("owner_email", null);
    const q = f.q?.trim().replace(/[%,()]/g, "");
    if (q) query = query.or(`business_name.ilike.%${q}%,owner_email.ilike.%${q}%,address.ilike.%${q}%,website_url.ilike.%${q}%,category.ilike.%${q}%,search_query.ilike.%${q}%`);
    const { data, error } = await query;
    if (error) throw new Error(`Supabase: ${error.message}`);
    all.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  const sort = (LEAD_SORTS as readonly string[]).includes(f.sort ?? "") ? (f.sort as LeadSort) : "newest";
  const desc = f.dir ? f.dir === "desc" : sort === "newest";
  const keyed = all.map((r) => {
    const loc = cityState(r.address);
    const trade = ((r.search_query as string | null)?.replace(/\s*\(backfill\)\s*$/, "").replace(/\s+in\s+.+$/, "") || r.category || null) as string | null;
    return { r, ...loc, trade };
  });
  const val = (x: (typeof keyed)[number]): string | number | null =>
    sort === "audit" ? x.r.audit_score : sort === "design" ? x.r.design_score : sort === "city" ? x.city?.toLowerCase() ?? null : sort === "state" ? (x.state ? `${x.state} ${x.city ?? ""}`.toLowerCase() : null) : sort === "trade" ? x.trade?.toLowerCase() ?? null : x.r.created_at;
  keyed.sort((a, b) => {
    const va = val(a), vb = val(b);
    if (va === null || va === undefined) return vb === null || vb === undefined ? 0 : 1;
    if (vb === null || vb === undefined) return -1;
    const c = va < vb ? -1 : va > vb ? 1 : 0;
    return desc ? -c : c;
  });
  const per = f.perPage ?? 200;
  const page = Math.max(1, f.page ?? 1);
  const slice = keyed.slice((page - 1) * per, page * per);
  const withEmail = all.filter((r) => r.owner_email).length;
  const rows = slice.map((x) => x.r);
  const placeIds = rows.map((r) => r.place_id).filter(Boolean);
  const slugs = new Map<string, string>();
  if (placeIds.length) {
    const { data: sites } = await db().from("sites").select("slug,place_id").in("place_id", placeIds);
    for (const s of sites ?? []) if (s.place_id) slugs.set(s.place_id, s.slug);
  }
  const out = rows.map((r, i) => ({
    id: r.id,
    name: r.business_name ?? "Unnamed",
    category: r.category,
    address: r.address,
    phone: r.phone_number,
    rating: r.rating,
    reviews: r.reviews_count,
    ownerName: r.owner_first_name,
    ownerEmail: r.owner_email,
    emailSource: r.email_source,
    website: r.website_url,
    mode: r.mode,
    auditScore: r.audit_score,
    designScore: r.design_score ?? null,
    auditLabel: r.audit_label,
    previewUrl: r.deployed_url,
    queued: Boolean(r.email_queued),
    error: r.error_message ?? r.build_error ?? null,
    siteSlug: r.place_id ? (slugs.get(r.place_id) ?? null) : null,
    createdAt: r.created_at,
    city: slice[i]!.city,
    state: slice[i]!.state,
    trade: slice[i]!.trade,
  }));
  return { rows: out, total: all.length, withEmail };
}

export interface OutreachRow {
  id: string;
  siteSlug: string;
  email: string;
  firstName: string | null;
  campaign: "Previews" | "Rebuilds" | "Other";
  status: string;
  stopReason: string | null;
  error: string | null;
  createdAt: string;
  stoppedAt: string | null;
}

export async function listOutreach(f: { q?: string; status?: string }): Promise<OutreachRow[]> {
  let query = db().from("outreach_sends").select("*").order("created_at", { ascending: false }).limit(500);
  if (f.status) query = query.eq("status", f.status);
  const q = f.q?.trim().replace(/[%,()]/g, "");
  if (q) query = query.or(`email.ilike.%${q}%,site_slug.ilike.%${q}%`);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase: ${error.message}`);
  const previews = process.env.INSTANTLY_CAMPAIGN_ID;
  const rebuilds = process.env.INSTANTLY_CAMPAIGN_ID_REBUILD;
  return (data ?? []).map((r) => ({
    id: r.id,
    siteSlug: r.site_slug,
    email: r.email,
    firstName: r.first_name,
    campaign: r.campaign_id === rebuilds ? "Rebuilds" : r.campaign_id === previews ? "Previews" : "Other",
    status: r.status,
    stopReason: r.stop_reason,
    error: r.error,
    createdAt: r.created_at,
    stoppedAt: r.stopped_at,
  }));
}

export interface ClaimRow {
  id: string;
  siteSlug: string;
  plan: string;
  period: string;
  email: string;
  doneForYou: boolean;
  outbound: boolean;
  createdAt: string;
  fulfilledAt: string | null;
  discountCode: string | null;
  discountAmount: number | null;
  amountTotal: number | null;
}

export async function listClaims(f: { q?: string; state?: string }): Promise<ClaimRow[]> {
  let query = db().from("claim_intents").select("*").order("created_at", { ascending: false }).limit(500);
  if (f.state === "paid") query = query.not("fulfilled_at", "is", null);
  if (f.state === "open") query = query.is("fulfilled_at", null);
  const q = f.q?.trim().replace(/[%,()]/g, "");
  if (q) query = query.or(`email.ilike.%${q}%,site_slug.ilike.%${q}%`);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id,
    siteSlug: r.site_slug,
    plan: r.plan,
    period: r.period,
    email: r.email,
    doneForYou: r.done_for_you,
    outbound: r.outbound,
    createdAt: r.created_at,
    fulfilledAt: r.fulfilled_at,
    discountCode: r.discount_code ?? null,
    discountAmount: r.discount_amount == null ? null : Number(r.discount_amount),
    amountTotal: r.amount_total == null ? null : Number(r.amount_total),
  }));
}

export interface SearchResults {
  sites: SiteListRow[];
  leads: LeadRow[];
  claims: ClaimRow[];
  outreach: OutreachRow[];
  todos: QueueItem[];
}

export async function globalSearch(q: string): Promise<SearchResults> {
  const term = q.trim().replace(/[%,()]/g, "");
  if (term.length < 2) return { sites: [], leads: [], claims: [], outreach: [], todos: [] };
  const [sites, leads, claims, outreach, tasks, messages] = await Promise.all([
    listSites({ q: term }),
    listLeads({ q: term, perPage: 20 }),
    listClaims({ q: term }),
    listOutreach({ q: term }),
    db().from("admin_tasks").select("*").or(`title.ilike.%${term}%,detail.ilike.%${term}%,site_slug.ilike.%${term}%`).order("created_at", { ascending: false }).limit(20),
    db().from("contact_messages").select("*").or(`email.ilike.%${term}%,business.ilike.%${term}%,name.ilike.%${term}%,message.ilike.%${term}%`).order("created_at", { ascending: false }).limit(20),
  ]);
  return {
    sites: sites.slice(0, 20),
    leads: leads.rows.slice(0, 20),
    claims: claims.slice(0, 20),
    outreach: outreach.slice(0, 20),
    todos: [...((tasks.data ?? []) as TaskRow[]).map(fromTask), ...((messages.data ?? []) as MessageRow[]).map(fromMessage)].slice(0, 20),
  };
}

export interface Integration {
  name: string;
  ok: boolean;
  detail: string;
  href: string;
}

export function integrationStatus(): Integration[] {
  const has = (...keys: string[]) => keys.every((k) => Boolean(process.env[k]));
  return [
    { name: "Supabase", ok: has("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"), detail: "Database and file storage", href: "https://supabase.com/dashboard/project/scyfhryenypwaqglntpf" },
    { name: "GoHighLevel email", ok: has("GHL_PRIVATE_TOKEN"), detail: "App emails and team notices", href: "https://app.gohighlevel.com" },
    { name: "GoHighLevel app", ok: has("GHL_CLIENT_ID", "GHL_CLIENT_SECRET", "GHL_APP_SHARED_SECRET"), detail: "Sign-in, webhooks, photo replies", href: "https://marketplace.gohighlevel.com" },
    { name: "Stripe", ok: has("STRIPE_SECRET_KEY"), detail: "Checkout and domain payments", href: "https://dashboard.stripe.com" },
    { name: "Vercel", ok: has("VERCEL_TOKEN"), detail: "Customer domains and registration", href: "https://vercel.com/site-zero-5cf09531/sitezero-app" },
    { name: "Instantly", ok: has("INSTANTLY_API_KEY", "INSTANTLY_CAMPAIGN_ID"), detail: "Cold email campaigns", href: "https://app.instantly.ai" },
    { name: "Google Places", ok: has("GOOGLE_PLACES_API_KEY"), detail: "Business data for previews", href: "https://console.cloud.google.com" },
    { name: "Claude", ok: has("ANTHROPIC_API_KEY"), detail: "Writing service pages and Spanish", href: "https://console.anthropic.com" },
  ];
}
