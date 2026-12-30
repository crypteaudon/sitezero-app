import "server-only";
import { notifyTeam, logEvent } from "./admin";
import { siteSubscription } from "./billing";
import { button, h1, layout, p, sendEmail } from "./email";
import { getOwnerEmail, updateSite } from "./sites";
import { stripeClient } from "./stripe";
import type { Site } from "./types";

/**
 * Add-ons owners can buy from their dashboard. Paid through Stripe Checkout (embedded), on the
 * same Stripe customer as their plan, so one card and one billing portal. Monthly add-ons are
 * their own small subscriptions, tagged addon_site (never site, which marks the plan).
 */
export type AddonId = "logo" | "brand_kit" | "gbp_care" | "estimate";

export interface Addon {
  id: AddonId;
  name: string;
  price: number;
  monthly: boolean;
  blurb: string;
  includes: string[];
  /** Plans that already include it. */
  includedIn?: string[];
}

export const ADDONS: Addon[] = [
  {
    id: "logo",
    name: "Logo design",
    price: 149,
    monthly: false,
    blurb: "A professional logo for your business, ready for your site, truck and cards.",
    includes: ["3 logo ideas to choose from", "2 rounds of changes", "Every file type you need", "Added to your website when you approve it"],
  },
  {
    id: "brand_kit",
    name: "Brand kit",
    price: 299,
    monthly: false,
    blurb: "Your logo plus everything that makes the business look the same everywhere.",
    includes: ["Logo design (3 ideas, 2 rounds of changes)", "Brand colors and fonts", "Business card, yard sign and truck magnet files", "Facebook and Google profile images", "Email signature", "Applied to your website automatically"],
  },
  {
    id: "gbp_care",
    name: "Google Business Profile care",
    price: 49,
    monthly: true,
    blurb: "We keep your Google listing active, where most of your calls start.",
    includes: ["A new post every week", "New photos added as you send them", "Replies drafted for every review, sent when you approve", "Hours and services kept in step with your site"],
  },
  {
    id: "estimate",
    name: "Instant price estimate",
    price: 29,
    monthly: true,
    blurb: "Visitors see your price ranges on your site, so they call ready to book.",
    includes: ["You set a price range for each service", "Shown beside your request form", "Visitors pick a service and see what most jobs cost", "Change prices any time"],
    includedIn: ["ai"],
  },
];

export const addonById = (id: string) => ADDONS.find((a) => a.id === id);

/** Whether the site has this add-on (bought, or included in its plan). */
export function hasAddon(site: Site, id: AddonId): boolean {
  const a = addonById(id);
  if (a?.includedIn && site.plan && a.includedIn.includes(site.plan)) return true;
  return Boolean(site.content.addons?.[id]?.since);
}

/** Opens an embedded Stripe checkout for an add-on. */
export async function startAddonCheckout(site: Site, id: AddonId, returnUrl: string): Promise<{ clientSecret: string }> {
  const a = addonById(id);
  if (!a) throw new Error("Unknown add-on");
  const sub = await siteSubscription(site.slug).catch(() => null);
  const customer = sub ? (typeof sub.customer === "string" ? sub.customer : sub.customer.id) : null;
  const email = customer ? null : await getOwnerEmail(site.id);
  const meta = { kind: "addon", addon: id, addon_site: site.slug };
  const session = await stripeClient().checkout.sessions.create({
    ui_mode: "embedded_page",
    mode: a.monthly ? "subscription" : "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: a.price * 100,
          product_data: { name: `SiteZero ${a.name}`, description: a.blurb },
          ...(a.monthly ? { recurring: { interval: "month" as const } } : {}),
        },
      },
    ],
    ...(customer ? { customer } : email ? { customer_email: email } : {}),
    client_reference_id: site.id,
    return_url: `${returnUrl}${returnUrl.includes("?") ? "&" : "?"}paid={CHECKOUT_SESSION_ID}`,
    metadata: meta,
    ...(a.monthly ? { subscription_data: { metadata: meta, description: `${a.name} for ${site.business.name}` } } : { payment_intent_data: { metadata: meta, description: `${a.name} for ${site.business.name}` } }),
  });
  if (!session.client_secret) throw new Error("Stripe returned no client secret");
  return { clientSecret: session.client_secret };
}

/**
 * After the return from checkout: if the session is paid and belongs to this site, turn the
 * add-on on, tell the team and email the owner. Safe to call more than once.
 */
export async function finishAddonCheckout(site: Site, sessionId: string): Promise<AddonId | null> {
  if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) return null;
  const s = await stripeClient().checkout.sessions.retrieve(sessionId).catch(() => null);
  if (!s || s.status !== "complete" || s.metadata?.kind !== "addon" || s.metadata?.addon_site !== site.slug) return null;
  const id = s.metadata.addon as AddonId;
  const a = addonById(id);
  if (!a) return null;
  const existing = site.content.addons?.[id];
  if (existing?.sessionId === sessionId) return id;
  const subscriptionId = typeof s.subscription === "string" ? s.subscription : (s.subscription?.id ?? null);
  await updateSite(site.id, { content: { addons: { ...(site.content.addons ?? {}), [id]: { since: new Date().toISOString(), sessionId, subscriptionId, price: a.price } } } });
  await logEvent({ site, kind: "addon", summary: `Bought ${a.name} ($${a.price}${a.monthly ? "/mo" : ""})`, actor: "owner" });
  if (id !== "estimate") {
    await notifyTeam({
      kind: "addon",
      site,
      title: `${a.name}: ${site.business.name}`,
      lines: [`${site.business.name} bought ${a.name} ($${a.price}${a.monthly ? "/mo" : ""}).`, ...a.includes.map((x) => `- ${x}`), "Reach out within one business day to get started."],
    });
  }
  const email = await getOwnerEmail(site.id);
  if (email) {
    const next =
      id === "estimate"
        ? "Set your price ranges in your dashboard under Add-ons, and they show on your site right away."
        : "We'll email you within one business day to get started.";
    await sendEmail({
      to: email,
      tags: ["sitezero-customer"],
      subject: `You added ${a.name}`,
      html: layout({ preheader: `Thanks for adding ${a.name}.`, body: h1(`Thanks for adding ${a.name}`) + p(next) + button("Open your dashboard", "https://mysitezero.com/dashboard/addons") }),
      text: `Thanks for adding ${a.name}. ${next}\n\nhttps://mysitezero.com/dashboard/addons`,
    }).catch((err) => console.error("addon email:", err));
  }
  return id;
}

/** Turns off monthly add-ons whose subscription was canceled (in the billing portal) or stopped being paid. */
export async function syncAddons(site: Site): Promise<void> {
  const owned = site.content.addons ?? {};
  let changed = false;
  const next = { ...owned };
  for (const [id, a] of Object.entries(owned)) {
    if (!a?.subscriptionId) continue;
    const sub = await stripeClient().subscriptions.retrieve(a.subscriptionId).catch(() => null);
    if (sub && ["canceled", "incomplete_expired", "unpaid"].includes(sub.status)) {
      delete next[id as AddonId];
      changed = true;
      await logEvent({ site, kind: "addon", summary: `${addonById(id)?.name ?? id} ended (${sub.status})`, actor: "system" });
    }
  }
  if (changed) await updateSite(site.id, { content: { addons: next } });
}
