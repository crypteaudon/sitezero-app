import "server-only";
import { notifyTeam, logEvent } from "./admin";
import { siteSubscription } from "./billing";
import { button, h1, layout, p, sendEmail } from "./email";
import { getOwnerEmail, getSiteForDashboard, updateSite } from "./sites";
import { deliverLogo } from "./logo/deliver";
import { stripeClient } from "./stripe";
import type { Site } from "./types";

/**
 * Add-ons owners can buy from their dashboard. Paid through Stripe Checkout (embedded), on the
 * same Stripe customer as their plan, so one card and one billing portal. Monthly add-ons are
 * their own small subscriptions, tagged addon_site (never site, which marks the plan).
 */
export type AddonId = "logo" | "brand_kit" | "estimate";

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
    blurb: "Design your logo in a few minutes: answer a few questions, see your options, pick the one you like.",
    includes: ["6 logo options from your answers", "A second round of 6 if none fit", "A designer takes over if you still haven't found it", "SVG and transparent PNG files, light and dark versions", "Added to your website when you pick it"],
  },
  {
    id: "brand_kit",
    name: "Logo and brand kit",
    price: 299,
    monthly: false,
    blurb: "The logo we design with you, plus everything that makes the business look the same everywhere.",
    includes: [
      "Everything in Logo",
      "Logo in every version: primary, dark and light, icon only, one color",
      "Colors with HEX and CMYK, plus approved text and background pairs",
      "Fonts and sizes for headlines, body and captions",
      "Photo, icon and illustration guide, plus an icon set in your colors",
      "Social profile and cover images, business cards, letterhead, email signature",
      "Your mission, elevator pitch, taglines, bios and tone of voice",
      "Do's and don'ts, an FAQ and one download with every file",
    ],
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

/** Launch offer: logo design is free (no checkout), and the brand kit is not offered. Flip back to sell them again. */
export const LOGO_FREE = true;
export const BRAND_KIT_ON = false;

export const addonById = (id: string) => ADDONS.find((a) => a.id === id);

/** What this site pays for an add-on: a brand kit costs the difference once the logo is bought. */
export function addonPrice(site: Site, id: AddonId): number {
  const a = addonById(id)!;
  if (id === "logo" && LOGO_FREE) return 0;
  if (id === "brand_kit" && site.content.addons?.logo?.since) return a.price - (site.content.addons.logo.price ?? 0);
  return a.price;
}

/** Whether the site has this add-on (bought, or included in its plan). */
export function hasAddon(site: Site, id: AddonId): boolean {
  const a = addonById(id);
  if (a?.includedIn && site.plan && a.includedIn.includes(site.plan)) return true;
  if (id === "logo" && site.content.addons?.brand_kit?.since) return true;
  return Boolean(site.content.addons?.[id]?.since);
}

/** Opens an embedded Stripe checkout for an add-on. */
export async function startAddonCheckout(site: Site, id: AddonId, returnUrl: string, extra: Record<string, string> = {}): Promise<{ clientSecret: string }> {
  const a = addonById(id);
  if (!a) throw new Error("Unknown add-on");
  const price = addonPrice(site, id);
  const sub = await siteSubscription(site.slug).catch(() => null);
  const customer = sub ? (typeof sub.customer === "string" ? sub.customer : sub.customer.id) : null;
  const email = customer ? null : await getOwnerEmail(site.id);
  const meta = { kind: "addon", addon: id, addon_site: site.slug, ...extra };
  const session = await stripeClient().checkout.sessions.create({
    ui_mode: "embedded_page",
    mode: a.monthly ? "subscription" : "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: price * 100,
          product_data: { name: price !== a.price ? "SiteZero brand kit for your logo" : `SiteZero ${a.name}`, description: a.blurb },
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
  const paid = Math.round((s.amount_total ?? a.price * 100) / 100);
  return grantAddon(site, id, { sessionId, subscriptionId, paid, manual: s.metadata?.manual === "1" });
}

/** Free logo (launch offer): turns the logo add-on on without checkout, then delivers it or hands it to a designer. */
export async function grantFreeLogo(site: Site, manual = false): Promise<AddonId | null> {
  return grantAddon(site, "logo", { sessionId: "free", subscriptionId: null, paid: 0, manual });
}

/** Turns an add-on on (paid or free), tells the team and emails the owner. */
async function grantAddon(site: Site, id: AddonId, o: { sessionId: string; subscriptionId: string | null; paid: number; manual: boolean }): Promise<AddonId | null> {
  const a = addonById(id);
  if (!a) return null;
  const { sessionId, subscriptionId, paid } = o;
  await updateSite(site.id, { content: { addons: { ...(site.content.addons ?? {}), [id]: { since: new Date().toISOString(), sessionId, subscriptionId, price: paid } } } });
  await logEvent({ site, kind: "addon", summary: paid ? `Bought ${a.name} ($${paid}${a.monthly ? "/mo" : ""})` : `Got ${a.name} (free)`, actor: "owner" });
  const fresh = (await getSiteForDashboard(site.id)) ?? site;
  const email = await getOwnerEmail(site.id);
  const mail = (subject: string, heading: string, text: string, cta: string, url: string) =>
    email
      ? sendEmail({
          to: email,
          tags: ["sitezero-customer"],
          subject,
          html: layout({ preheader: text, body: h1(heading) + p(text) + button(cta, url) }),
          text: `${text}\n\n${url}`,
        }).catch((err) => console.error("addon email:", err))
      : null;

  if (id === "logo" || id === "brand_kit") {
    const d = fresh.content.logoDesign;
    const kitUrl = "https://mysitezero.com/dashboard/brand-kit";
    if (o.manual && d?.manual) {
      await updateSite(site.id, { content: { logoDesign: { ...d, manual: { ...d.manual, paid: true } } } });
      const ans = d.input;
      await notifyTeam({
        kind: "addon",
        site,
        title: `Logo designer needed: ${site.business.name}`,
        lines: [
          `${site.business.name} ${paid ? `paid for ${a.name} ($${paid})` : `got ${a.name} free`} and asked for a designer after two rounds of options.`,
          `Their notes: ${d.manual.notes || "(none)"}`,
          ans ? `Their brief: name "${ans.name}"${ans.sub ? `, second line "${ans.sub}"` : ""}; styles ${ans.types.join("/") || "any"}; vibe ${ans.brief?.vibes.join(" + ") || "any"}; colors ${ans.brief?.designerColors ? "designer's choice" : `${ans.palette.primary} / ${ans.palette.accent}`}${ans.icon ? `; icon ${ans.icon}` : ""}${ans.brief?.uses.length ? `; goes on ${ans.brief.uses.join(", ")}` : ""}${ans.brief?.different ? `; why people pick them: ${ans.brief.different}` : ""}${ans.brief?.avoid ? `; hard no's: ${ans.brief.avoid}` : ""}.` : "",
          "Open the site in admin, then Logo studio, to build and deliver their logo. Reach out within one business day.",
        ].filter(Boolean),
      });
      await mail(`A designer is on your logo`, "A designer is on your logo", "Thanks. A SiteZero designer will email you within one business day to talk through what you want, then send you new options.", "Open your dashboard", "https://mysitezero.com/dashboard/addons");
    } else if (d?.pending || (id === "brand_kit" && d?.final)) {
      const config = d.pending?.config ?? d.final!;
      await deliverLogo(fresh, config, id === "brand_kit");
      await mail(
        id === "brand_kit" ? "Your brand kit is ready" : "Your new logo is ready",
        id === "brand_kit" ? "Your brand kit is ready" : "Your new logo is ready",
        id === "brand_kit"
          ? "Your logo is on your website, and your brand kit is ready: every logo file, your colors and fonts, templates for cards, social and letterhead, and your brand voice. Download it all in one file."
          : "Your logo is on your website now. Download every version (SVG and PNG, light and dark) from your dashboard.",
        id === "brand_kit" ? "Open your brand kit" : "Get your logo files",
        id === "brand_kit" ? kitUrl : "https://mysitezero.com/dashboard/addons/logo",
      );
    } else {
      await notifyTeam({ kind: "addon", site, title: `${a.name}: ${site.business.name}`, lines: [`${site.business.name} got ${a.name}${paid ? ` ($${paid})` : " free"} without a logo picked. Check in with them.`] });
      await mail(`You added ${a.name}`, `Thanks for adding ${a.name}`, "Design your logo any time from your dashboard under Add-ons.", "Design your logo", "https://mysitezero.com/dashboard/addons/logo");
    }
    return id;
  }

  await mail(`You added ${a.name}`, `Thanks for adding ${a.name}`, "Set your price ranges in your dashboard under Add-ons, and they show on your site right away.", "Open your dashboard", "https://mysitezero.com/dashboard/addons");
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
