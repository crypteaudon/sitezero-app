import "server-only";
import { domainConnectedEmail, sendEmail } from "./email";
import { getOwnerEmail, updateSite } from "./sites";
import type { Site } from "./types";
import { domainState, type DomainState } from "./vercel-domains";

/**
 * Checks a site's own domain and, the first time it's connected, records it and emails the owner.
 * Returns the current state.
 */
export async function checkAndNotify(site: Site): Promise<DomainState> {
  if (!site.customDomain) return "not-added";
  const state = await domainState(site.customDomain);
  if (state === "connected" && !site.content.domainConnectedAt && site.status === "active") {
    await updateSite(site.id, { content: { domainConnectedAt: new Date().toISOString() } });
    const to = await getOwnerEmail(site.id);
    if (to) await sendEmail(domainConnectedEmail({ to, business: site.business.name, domain: site.customDomain })).catch((e) => console.error("domain email:", e));
  }
  return state;
}
