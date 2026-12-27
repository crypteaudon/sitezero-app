import "server-only";

/**
 * Instantly (cold email), API v2. The API key needs: leads:create, leads:delete,
 * block_list_entries:create (or the matching :all scopes).
 */
const BASE = "https://api.instantly.ai/api/v2";

export function hasInstantly(): boolean {
  return Boolean(process.env.INSTANTLY_API_KEY && process.env.INSTANTLY_CAMPAIGN_ID);
}

export const campaignId = () => process.env.INSTANTLY_CAMPAIGN_ID ?? "";

/** Campaign for businesses that already have a website (we rebuild it); falls back to the main one. */
export const rebuildCampaignId = () => process.env.INSTANTLY_CAMPAIGN_ID_REBUILD || campaignId();

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.INSTANTLY_API_KEY}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Instantly ${method} ${path} failed (${res.status}): ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

export interface InstantlyLeadInput {
  email: string;
  firstName?: string | null;
  companyName: string;
  variables: Record<string, string>;
}

/** Adds a lead to the campaign, which starts its email sequence. Skips addresses already used. */
export async function addLead(lead: InstantlyLeadInput, opts: { test?: boolean; campaign?: string } = {}): Promise<string | null> {
  const res = await call<{ id?: string }>("POST", "/leads", {
    campaign: opts.campaign || campaignId(),
    email: lead.email,
    first_name: lead.firstName ?? undefined,
    company_name: lead.companyName,
    custom_variables: lead.variables,
    // Test sends reuse the same address, so they don't skip duplicates or verify.
    skip_if_in_workspace: !opts.test,
    skip_if_in_campaign: !opts.test,
    verify_leads_on_import: !opts.test && process.env.INSTANTLY_VERIFY_LEADS !== "false",
  });
  return res.id ?? null;
}

/** Removes a lead, which stops any emails still to come in its sequence. */
export async function deleteLead(id: string): Promise<void> {
  await call("DELETE", `/leads/${encodeURIComponent(id)}`);
}

/** Blocks an address across every campaign (used when someone opts out). */
export async function blockEmail(email: string): Promise<void> {
  await call("POST", "/block-lists-entries", { bl_value: email });
}
