import "server-only";
import { INDUSTRY_PROFILES } from "./industries";
import { gaps, topGap } from "./audit-report";
import { addLead, blockEmail, campaignId, deleteLead, hasInstantly, rebuildCampaignId } from "./instantly";
import { db, getClaimToken } from "./sites";
import type { Site } from "./types";
import { APP_ORIGIN, claimUrl, previewUrl } from "./urls";

/**
 * Preview outreach through Instantly. The emails themselves live in the Instantly campaign
 * (plain text, from the gositezero.com mailbox); this fills in each lead's links and stops the
 * sequence when the business claims its site or removes its preview.
 */
export interface QueueResult {
  queued: boolean;
  reason?: string;
  leadId?: string | null;
}

/** Variables available in the Instantly campaign as {{name}}. */
export async function outreachVariables(site: Site, firstName?: string | null): Promise<Record<string, string>> {
  const token = await getClaimToken(site.slug);
  const b = site.business;
  const audit = site.content.audit;
  const trade = INDUSTRY_PROFILES[site.industry].label.toLowerCase();
  const reviews =
    b.rating && b.reviewCount ? `Your ${b.rating.toFixed(1)}-star rating from ${b.reviewCount} Google reviews is front and center.` : "";
  return {
    custom_greeting: firstName?.trim() ? `Hi ${firstName.trim()},` : "Hi there,",
    custom_business: b.name,
    custom_city: b.city ?? "",
    custom_trade: trade,
    custom_reviews_line: reviews,
    custom_preview_link: previewUrl(site.slug),
    custom_claim_link: claimUrl(site.slug, token ?? undefined),
    custom_remove_link: `${APP_ORIGIN}/remove/${site.slug}`,
    // Kept for the engine's existing campaign copy.
    custom_website_link: previewUrl(site.slug),
    // Rebuild campaign (businesses that already have a website).
    custom_score: audit ? String(audit.score) : "",
    custom_top_issue: audit ? topGap(audit) : "",
    custom_issue_count: audit ? String(gaps(audit).length) : "",
    custom_report_link: audit ? reportUrl(site.slug) : "",
  };
}

export const reportUrl = (slug: string) => `${APP_ORIGIN}/report/${slug}`;

/** Rebuild leads (we checked their current website) go to their own campaign. */
const campaignFor = (site: Site) => (site.content.audit ? rebuildCampaignId() : campaignId());

export async function queueOutreach(site: Site, to: { email: string; firstName?: string | null }, opts: { test?: boolean } = {}): Promise<QueueResult> {
  if (!hasInstantly()) return { queued: false, reason: "Instantly isn't set up (INSTANTLY_API_KEY / INSTANTLY_CAMPAIGN_ID)." };
  if (site.status !== "preview" || site.content.removedAt) return { queued: false, reason: "Only active previews can be emailed." };
  const email = to.email.trim().toLowerCase();

  if (!opts.test) {
    const { data: blocked } = await db().from("outreach_sends").select("id").ilike("email", email).not("stop_reason", "is", null).limit(1);
    if (blocked?.length) return { queued: false, reason: "This address was already stopped (claimed or opted out)." };
  }

  const campaign = campaignFor(site);
  if (!campaign) return { queued: false, reason: "Instantly isn't set up for rebuild leads (INSTANTLY_CAMPAIGN_ID_REBUILD)." };
  const variables = await outreachVariables(site, to.firstName);
  try {
    const leadId = await addLead({ email, firstName: to.firstName, companyName: site.business.name, variables }, { ...opts, campaign });
    if (!opts.test) {
      const row = { site_slug: site.slug, email, first_name: to.firstName ?? null, campaign_id: campaign, instantly_lead_id: leadId, status: "queued", error: null };
      const { data: existing } = await db().from("outreach_sends").select("id").eq("email", email).eq("campaign_id", campaign).limit(1);
      if (existing?.length) await db().from("outreach_sends").update(row).eq("id", existing[0].id);
      else await db().from("outreach_sends").insert(row);
    }
    return { queued: true, leadId };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (!opts.test) {
      const { data: existing } = await db().from("outreach_sends").select("id").eq("email", email).eq("campaign_id", campaign).limit(1);
      const fail = { site_slug: site.slug, email, campaign_id: campaign, status: "failed", error: message.slice(0, 500) };
      if (existing?.length) await db().from("outreach_sends").update(fail).eq("id", existing[0].id);
      else await db().from("outreach_sends").insert(fail);
    }
    return { queued: false, reason: message };
  }
}

/**
 * Stops the sequence for a preview: on claim (they bought) or removal (they opted out; also
 * blocks the address in Instantly so no campaign emails them again). Never throws.
 */
export async function stopOutreach(slug: string, reason: "claimed" | "removed"): Promise<void> {
  if (!process.env.INSTANTLY_API_KEY) return;
  try {
    const { data } = await db().from("outreach_sends").select("id,email,instantly_lead_id,status").eq("site_slug", slug).is("stopped_at", null);
    for (const row of data ?? []) {
      if (row.instantly_lead_id) await deleteLead(row.instantly_lead_id).catch((e) => console.error("instantly delete:", e));
      if (reason === "removed") await blockEmail(row.email).catch((e) => console.error("instantly block:", e));
      await db().from("outreach_sends").update({ status: "stopped", stop_reason: reason, stopped_at: new Date().toISOString() }).eq("id", row.id);
    }
  } catch (err) {
    console.error("stopOutreach:", err);
  }
}
