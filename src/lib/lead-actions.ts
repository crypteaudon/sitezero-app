"use server";

import { after } from "next/server";
import { leadEmail, sendEmail } from "./email";
import { pushLeadToGhl } from "./ghl-api";
import { toE164 } from "./phone";
import { markLeadEmailed, markLeadInGhl, saveSiteLead } from "./site-leads";
import { ensureManageToken, getOwnerEmail, getSiteBySlug } from "./sites";
import { checkSpam } from "./spam";
import { APP_ORIGIN } from "./urls";

export type LeadResult = { ok: true } | { ok: false; message: string };

const clip = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);

/**
 * The request form on a live customer website. Saves the request for the owner's Leads page and
 * emails it to them. Bots get a quiet "sent" so they don't retry.
 */
export async function submitLead(form: FormData): Promise<LeadResult> {
  const slug = clip(form.get("site"), 120);
  const name = clip(form.get("name"), 120);
  const phone = clip(form.get("phone"), 40);
  const service = clip(form.get("service"), 120) || null;
  const budget = clip(form.get("budget"), 80) || null;
  const message = clip(form.get("message"), 2000) || null;
  const page = clip(form.get("page"), 300) || null;

  const site = slug ? await getSiteBySlug(slug) : null;
  // Previews and demos never send: the form explains that on screen.
  if (!site || site.status !== "active") return { ok: false, message: "This form isn't taking requests right now. Please call instead." };
  if (!name || phone.replace(/\D/g, "").length < 7) return { ok: false, message: "Add your name and a phone number we can reach you on." };

  const verdict = await checkSpam({ form: "lead", honeypot: form.get("company"), startedAt: form.get("_t"), plain: [name, phone, service], text: message });
  if (!verdict.ok) {
    if (verdict.reason === "rate limit") return { ok: false, message: "That's a lot of requests in a short time. Please call instead." };
    return { ok: true };
  }

  const id = await saveSiteLead(site.id, { name, phone, service, budget, message, page });
  if (!id) return { ok: false, message: "Something went wrong sending your request. Please call instead." };

  // Into the owner's app inbox (phone notification, reply by text), when their account is linked.
  if (site.ghlLocationId) {
    const locationId = site.ghlLocationId;
    after(async () => {
      const res = await pushLeadToGhl(locationId, { name, phone: toE164(phone) ?? phone, service, budget, message, page });
      if (res.error) console.error("lead to GoHighLevel:", res.error);
      await markLeadInGhl(id, res.contactId, res.messaged);
    });
  }

  after(async () => {
    const to = await getOwnerEmail(site.id);
    if (!to) return;
    const token = await ensureManageToken(site.slug);
    const leadsUrl = token ? `${APP_ORIGIN}/manage/${site.slug}?t=${encodeURIComponent(token)}&next=leads` : null;
    const sent = await sendEmail(leadEmail({ to, business: site.business.name, lead: { name, phone, service, budget, message }, leadsUrl }));
    if (sent) await markLeadEmailed(id);
  });
  return { ok: true };
}
