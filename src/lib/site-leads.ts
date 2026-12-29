import "server-only";
import { hasSupabase } from "./config";
import { db } from "./sites";

/** A request someone sent through an owner's website form. */
export interface SiteLead {
  id: string;
  name: string;
  phone: string;
  service: string | null;
  budget: string | null;
  message: string | null;
  page: string | null;
  createdAt: string;
  readAt: string | null;
  /** The contact in the owner's GoHighLevel account, once the request was sent there. */
  ghlContactId: string | null;
}

interface Row {
  id: string;
  name: string;
  phone: string;
  service: string | null;
  budget: string | null;
  message: string | null;
  page: string | null;
  created_at: string;
  read_at: string | null;
  ghl_contact_id: string | null;
}

const toLead = (r: Row): SiteLead => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  service: r.service,
  budget: r.budget,
  message: r.message,
  page: r.page,
  createdAt: r.created_at,
  readAt: r.read_at,
  ghlContactId: r.ghl_contact_id ?? null,
});

export async function saveSiteLead(siteId: string, l: Omit<SiteLead, "id" | "createdAt" | "readAt" | "ghlContactId">): Promise<string | null> {
  if (!hasSupabase()) return null;
  const { data, error } = await db()
    .from("site_leads")
    .insert({ site_id: siteId, name: l.name, phone: l.phone, service: l.service, budget: l.budget, message: l.message, page: l.page })
    .select("id")
    .single();
  if (error) {
    console.error("saveSiteLead:", error.message);
    return null;
  }
  return data.id as string;
}

export async function markLeadEmailed(id: string): Promise<void> {
  await db().from("site_leads").update({ emailed: true }).eq("id", id);
}

/** Newest first. */
export async function listSiteLeads(siteId: string, limit = 200): Promise<SiteLead[]> {
  if (!hasSupabase()) return [];
  const { data } = await db()
    .from("site_leads")
    .select("id,name,phone,service,budget,message,page,created_at,read_at,ghl_contact_id")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as Row[]).map(toLead);
}

/** Marks every unread request for this site as seen (the owner opened the Leads page). */
export async function markSiteLeadsRead(siteId: string): Promise<void> {
  if (!hasSupabase()) return;
  await db().from("site_leads").update({ read_at: new Date().toISOString() }).eq("site_id", siteId).is("read_at", null);
}

export async function unreadSiteLeads(siteId: string): Promise<number> {
  if (!hasSupabase()) return 0;
  const { count } = await db().from("site_leads").select("id", { count: "exact", head: true }).eq("site_id", siteId).is("read_at", null);
  return count ?? 0;
}

export async function markLeadInGhl(id: string, contactId: string | null, messaged: boolean): Promise<void> {
  const { error } = await db().from("site_leads").update({ ghl_contact_id: contactId, ghl_synced: messaged }).eq("id", id);
  if (error) console.error("markLeadInGhl:", error.message);
}
