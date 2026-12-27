import "server-only";
import { notifyTeam } from "./admin";
import { domainConnectedEmail, sendEmail } from "./email";
import { getOwnerEmail, getSiteForDashboard, updateSite } from "./sites";
import { createDomainCheckout, domainCheckout } from "./stripe";
import type { Site } from "./types";
import { addDomain } from "./vercel-domains";
import { buyDomain, RegistrarError, searchDomains, type DomainOffer, type RegistrantContact } from "./vercel-registrar";

/**
 * New domains, at cost: the owner picks a name, pays us exactly Vercel's price through Stripe,
 * and only then do we register it with the owner as the registrant and connect it to the site.
 * We never buy before the customer has paid.
 */

/** We don't offer names above this first-year price (premium or unusual TLDs). */
const MAX_PRICE = 40;
// .com first. No .us (needs extra residency fields) or teaser-priced TLDs.
const TLDS = ["com", "net", "co"];

/**
 * The registrant email on every domain we register: the SiteZero Vercel team owner's email.
 * Vercel verifies the registrant automatically when it matches, so customers never get a
 * verification email they'd need a Vercel login for. The business stays the legal owner
 * (name, organization, address); WHOIS privacy hides all of it. If a customer leaves, switch
 * the registrant email to theirs and send the transfer code.
 */
const REGISTRANT_EMAIL = process.env.DOMAIN_CONTACT_EMAIL || "donjayhawkins@gmail.com";

const STATES: Record<string, string> = {
  georgia: "GA", alabama: "AL", florida: "FL", tennessee: "TN", "south carolina": "SC", "north carolina": "NC", texas: "TX",
};

function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(llc|inc|co|corp|company|ltd|pllc|l\.l\.c\.)\b\.?/g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Candidate names built from the business name, city and state. */
export function candidateNames(site: Site, query?: string): string[] {
  const base = words(query?.replace(/\.[a-z.]+$/i, "") || site.business.name);
  const full = base.join("");
  const short = base.filter((w) => w !== "and" && w !== "the").join("");
  const city = words(site.business.city ?? "").join("");
  const region = site.business.region ?? "";
  const state = (region.length === 2 ? region : STATES[region.toLowerCase()] ?? "").toLowerCase();
  const stems = [...new Set([full, short, city && `${short}${city}`, state && `${short}${state}`, `${short}pros`].filter((s) => s && s.length >= 3 && s.length <= 50))];
  const names: string[] = [];
  for (const stem of stems) for (const tld of stem === full || stem === short ? TLDS : ["com"]) names.push(`${stem}.${tld}`);
  if (query && /\.[a-z]{2,}$/i.test(query.trim())) names.unshift(query.trim().toLowerCase());
  return [...new Set(names)].slice(0, 40);
}

export async function suggestDomains(site: Site, query?: string): Promise<DomainOffer[]> {
  const offers = await searchDomains(candidateNames(site, query));
  const rank = (d: string) => (d.endsWith(".com") ? 0 : 1);
  return offers
    .filter((o) => o.price <= MAX_PRICE && o.renewalPrice <= MAX_PRICE)
    .sort((a, b) => rank(a.domain) - rank(b.domain) || a.renewalPrice - b.renewalPrice)
    .slice(0, 8);
}

export function validContact(c: RegistrantContact): string | null {
  for (const k of ["firstName", "lastName", "email", "phone", "address1", "city", "state", "zip"] as const) if (!c[k]?.trim()) return "Fill in every field.";
  if (!/^\+[1-9]\d{7,14}$/.test(c.phone)) return "Enter a valid phone number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return "Enter a valid email.";
  if (!/^\d{5}(-\d{4})?$/.test(c.zip)) return "Enter a 5-digit ZIP code.";
  return null;
}

/** Re-checks the price, opens a Stripe payment for exactly that amount, and records the pending purchase. */
export async function startDomainPurchase(site: Site, domain: string, contact: RegistrantContact, returnUrl: string): Promise<{ clientSecret: string; price: number }> {
  const [offer] = await searchDomains([domain]);
  if (!offer || offer.price > MAX_PRICE) throw new Error("That domain isn't available anymore. Pick another one.");
  const { id, clientSecret } = await createDomainCheckout({
    domain,
    price: offer.price,
    email: contact.email,
    siteId: site.id,
    slug: site.slug,
    returnUrl,
    contact: JSON.stringify(contact),
  });
  await updateSite(site.id, { content: { domainPurchase: { domain, price: offer.price, sessionId: id, status: "pending", startedAt: new Date().toISOString() } } });
  return { clientSecret, price: offer.price };
}

/**
 * Finishes a paid purchase: registers the domain in the owner's name and connects it. Safe to
 * call repeatedly (from the return page and the 15-minute job). Returns the purchase status.
 */
export async function finishDomainPurchase(site: Site): Promise<"none" | "pending" | "registered" | "failed" | "unpaid"> {
  const p = site.content.domainPurchase;
  if (!p) return "none";
  if (p.status !== "pending") return p.status;

  const checkout = await domainCheckout(p.sessionId);
  if (!checkout.paid) {
    if (checkout.expired) await updateSite(site.id, { content: { domainPurchase: undefined } });
    return "unpaid";
  }
  if (checkout.metadata.domain !== p.domain || Math.abs(checkout.amount - p.price) > 0.005) {
    await updateSite(site.id, { content: { domainPurchase: { ...p, status: "failed", error: "Payment didn't match the domain or price" } } });
    await notifyTeam({ kind: "domain_mismatch", site, title: `Domain purchase mismatch for ${site.business.name}`, lines: [`Domain: ${p.domain}`, `Paid: $${checkout.amount}`, `Expected: $${p.price}`, `Stripe session: ${p.sessionId}`, "Check and refund in Stripe if needed."] });
    return "failed";
  }

  // Claim the purchase first so two callers can't both buy.
  const claimed = await updateSite(site.id, { content: { domainPurchase: { ...p, status: "registered", registeredAt: new Date().toISOString() } } });
  if (!claimed) return "pending";

  let contact: RegistrantContact;
  try {
    contact = { ...(JSON.parse(checkout.metadata.contact ?? "{}") as RegistrantContact), country: "US", companyName: site.business.name };
  } catch {
    contact = {} as RegistrantContact;
  }

  try {
    // The owner's own email gets our notices; the registry record uses the team owner email.
    const orderId = await buyDomain(p.domain, p.price, { ...contact, email: REGISTRANT_EMAIL });
    await addDomain(p.domain);
    // Registered with Vercel, so DNS is set up already; the registered email stands in for the connected one.
    const now = new Date().toISOString();
    await updateSite(site.id, { customDomain: p.domain, content: { domainConnectedAt: now, domainPurchase: { ...p, status: "registered", orderId, registeredAt: now } } });
    const to = contact.email || (await getOwnerEmail(site.id));
    if (to) await sendEmail(domainRegisteredEmail({ to, business: site.business.name, domain: p.domain })).catch(() => {});
    await notifyTeam({ kind: "info", site, title: `Domain registered: ${p.domain}`, lines: [`Business: ${site.business.name}`, `Price charged at cost: $${p.price}`, `Vercel order: ${orderId}`, "Auto-renew is off. Bill the customer before renewing next year."] });
    return "registered";
  } catch (err) {
    // Another caller may have bought it a moment ago.
    const fresh = await getSiteForDashboard(site.id);
    if (fresh?.customDomain === p.domain && fresh.content.domainPurchase?.orderId) return "registered";
    const message = err instanceof RegistrarError ? `${err.code}: ${err.message}` : err instanceof Error ? err.message : String(err);
    await updateSite(site.id, { content: { domainPurchase: { ...p, status: "failed", error: message.slice(0, 300) } } });
    await notifyTeam({
      kind: "domain_failed",
      site,
      title: `Domain registration FAILED for ${site.business.name}`,
      lines: [
        `Domain: ${p.domain}`,
        `Customer paid: $${p.price} (Stripe session ${p.sessionId})`,
        `Error: ${message}`,
        "Retry it from the admin panel, register it by hand in Vercel, or refund the customer in Stripe.",
      ],
    });
    return "failed";
  }
}

function domainRegisteredEmail(o: { to: string; business: string; domain: string }) {
  const email = domainConnectedEmail(o);
  return {
    ...email,
    subject: `${o.domain} is registered to ${o.business}`,
    text: `${o.domain} is registered to ${o.business} and connected to its website. It can take up to an hour to start working.\n\nThere's nothing for you to do: SiteZero is the domain's technical contact, so we handle renewals and any registry emails. Your details are kept private, and you can take the domain with you anytime.\n\nQuestions? Just reply to this email.`,
    html: email.html.replace(
      /<h1[^>]*>.*?<\/h1>/,
      `<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;color:#0B1B3F;">${o.domain} is registered to ${o.business}</h1><p style="margin:0 0 14px;">There's nothing for you to do. SiteZero is the domain's technical contact, so we handle renewals and any registry emails. Your details are kept private, and you can take the domain with you anytime.</p>`,
    ),
  };
}
