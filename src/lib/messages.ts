import "server-only";
import { hasSupabase } from "./config";
import { db } from "./sites";
import { INDUSTRIES, type Industry, type PlanId } from "./types";
import { isPlanId } from "./plans";

/**
 * Messages from SiteZero to paying customers, shown in their dashboard inbox. The admin picks
 * who gets one by plan, trade, state, city and how long they've been a customer.
 */

export interface Audience {
  plans: PlanId[];
  trades: Industry[];
  states: string[];
  city?: string;
  /** Customer for at least this many days */
  minDays?: number;
  /** Customer for fewer than this many days */
  maxDays?: number;
  /** Sent to one customer from their admin page (by slug) */
  site?: string;
}

export interface Customer {
  id: string;
  slug: string;
  name: string;
  plan: PlanId;
  industry: Industry;
  city: string;
  state: string;
  /** When they became a customer (their checkout was fulfilled) */
  since: string;
}

export interface InboxMessage {
  id: string;
  title: string;
  body: string;
  linkUrl: string | null;
  linkLabel: string | null;
  sentAt: string;
  readAt: string | null;
}

export interface SentMessage {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  recipients: number;
  read: number;
  sentBy: string;
  sentAt: string;
}

const DAY = 86_400_000;

/** Reads audience filters from a form or search params. Anything unknown is dropped. */
export function parseAudience(get: (key: string) => string[]): Audience {
  const num = (k: string) => {
    const n = Number(get(k)[0]);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
  };
  const city = (get("city")[0] ?? "").trim().slice(0, 80);
  return {
    plans: get("plan").filter(isPlanId),
    trades: get("trade").filter((t): t is Industry => (INDUSTRIES as readonly string[]).includes(t)),
    states: get("state").map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z]{2}$/.test(s)),
    city: city || undefined,
    minDays: num("minDays"),
    maxDays: num("maxDays"),
  };
}

/** Every paying customer: live, on a plan, not a demo. */
export async function payingCustomers(): Promise<Customer[]> {
  if (!hasSupabase()) return [];
  const [{ data: sites }, { data: claims }] = await Promise.all([
    db().from("sites").select("id,slug,plan,industry,business,created_at").eq("status", "active").not("plan", "is", null).neq("source", "demo"),
    db().from("claim_intents").select("site_slug,fulfilled_at").not("fulfilled_at", "is", null),
  ]);
  const since = new Map<string, string>();
  for (const c of claims ?? []) {
    const prev = since.get(c.site_slug);
    if (!prev || c.fulfilled_at < prev) since.set(c.site_slug, c.fulfilled_at);
  }
  return (sites ?? []).map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.business?.name ?? s.slug,
    plan: s.plan,
    industry: s.industry,
    city: s.business?.city ?? "",
    state: (s.business?.region ?? "").toUpperCase(),
    since: since.get(s.slug) ?? s.created_at,
  }));
}

export function matches(c: Customer, a: Audience, now = Date.now()): boolean {
  if (a.site && c.slug !== a.site) return false;
  if (a.plans.length && !a.plans.includes(c.plan)) return false;
  if (a.trades.length && !a.trades.includes(c.industry)) return false;
  if (a.states.length && !a.states.includes(c.state)) return false;
  if (a.city && c.city.toLowerCase() !== a.city.toLowerCase()) return false;
  const days = (now - new Date(c.since).getTime()) / DAY;
  if (a.minDays && days < a.minDays) return false;
  if (a.maxDays && days >= a.maxDays) return false;
  return true;
}

export async function audienceCustomers(a: Audience): Promise<Customer[]> {
  const now = Date.now();
  return (await payingCustomers()).filter((c) => matches(c, a, now));
}

/** A link in a message: a dashboard page or a full https address. */
export function cleanLink(url: string): string | null {
  const u = url.trim();
  if (/^\/dashboard(\/[a-z0-9-/]*)?(\?[\w=&-]*)?(#[\w-]*)?$/i.test(u)) return u;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Sends a message to everyone the audience matches right now. Returns how many got it. */
export async function sendCustomerMessage(m: { title: string; body: string; linkUrl: string | null; linkLabel: string | null; audience: Audience; sentBy: string }): Promise<number> {
  const to = await audienceCustomers(m.audience);
  if (!to.length) return 0;
  const { data, error } = await db()
    .from("customer_messages")
    .insert({ title: m.title, body: m.body, link_url: m.linkUrl, link_label: m.linkLabel, audience: m.audience, recipients: to.length, sent_by: m.sentBy })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Couldn't save the message");
  const { error: rErr } = await db()
    .from("customer_message_recipients")
    .insert(to.map((c) => ({ message_id: data.id, site_id: c.id })));
  if (rErr) {
    await db().from("customer_messages").delete().eq("id", data.id);
    throw new Error(rErr.message);
  }
  return to.length;
}

export async function sentMessages(limit = 30): Promise<SentMessage[]> {
  if (!hasSupabase()) return [];
  const { data } = await db().from("customer_messages").select("id,title,body,audience,recipients,sent_by,created_at").order("created_at", { ascending: false }).limit(limit);
  if (!data?.length) return [];
  const { data: reads } = await db()
    .from("customer_message_recipients")
    .select("message_id")
    .in("message_id", data.map((m) => m.id))
    .not("read_at", "is", null);
  const readCount = new Map<string, number>();
  for (const r of reads ?? []) readCount.set(r.message_id, (readCount.get(r.message_id) ?? 0) + 1);
  return data.map((m) => ({
    id: m.id,
    title: m.title,
    body: m.body,
    audience: m.audience as Audience,
    recipients: m.recipients,
    read: readCount.get(m.id) ?? 0,
    sentBy: m.sent_by,
    sentAt: m.created_at,
  }));
}

/** A customer's inbox, newest first. */
export async function inbox(siteId: string, limit = 50): Promise<InboxMessage[]> {
  if (!hasSupabase()) return [];
  const { data } = await db()
    .from("customer_message_recipients")
    .select("read_at,created_at,customer_messages(id,title,body,link_url,link_label)")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).flatMap((r) => {
    const m = (Array.isArray(r.customer_messages) ? r.customer_messages[0] : r.customer_messages) as
      | { id: string; title: string; body: string; link_url: string | null; link_label: string | null }
      | null;
    return m ? [{ id: m.id, title: m.title, body: m.body, linkUrl: m.link_url, linkLabel: m.link_label, sentAt: r.created_at, readAt: r.read_at }] : [];
  });
}

export async function unreadMessages(siteId: string): Promise<number> {
  if (!hasSupabase()) return 0;
  const { count } = await db().from("customer_message_recipients").select("message_id", { count: "exact", head: true }).eq("site_id", siteId).is("read_at", null);
  return count ?? 0;
}

export async function markMessagesRead(siteId: string): Promise<void> {
  await db().from("customer_message_recipients").update({ read_at: new Date().toISOString() }).eq("site_id", siteId).is("read_at", null);
}

/** One line describing who a message went to, for the admin's history. */
export function audienceLabel(a: Audience, planName: (p: PlanId) => string, tradeName: (t: Industry) => string): string {
  if (a.site) return `One customer (${a.site})`;
  const parts: string[] = [];
  parts.push(a.plans.length ? a.plans.map(planName).join(", ") : "All plans");
  if (a.trades.length) parts.push(a.trades.map(tradeName).join(", "));
  if (a.city) parts.push(a.city);
  if (a.states.length) parts.push(a.states.join(", "));
  if (a.minDays && a.maxDays) parts.push(`customer ${a.minDays}–${a.maxDays} days`);
  else if (a.minDays) parts.push(`customer ${a.minDays}+ days`);
  else if (a.maxDays) parts.push(`customer under ${a.maxDays} days`);
  return parts.join(" · ");
}
