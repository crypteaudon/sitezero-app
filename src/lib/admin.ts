import "server-only";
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
  const t = verifyToken<{ p: string; exp: number; email: string }>((await cookies()).get(COOKIE)?.value, "admin");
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
  | "texting_submit";

export const TASK_LABEL: Record<TaskKind | "message", string> = {
  link_account: "Link account",
  setup_dfy: "Done-for-you setup",
  domain_help: "Connect domain",
  domain_failed: "Domain failed",
  domain_mismatch: "Domain payment",
  texting_start: "Add phone number",
  texting_submit: "Submit texting",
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
