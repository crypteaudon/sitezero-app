import "server-only";
import type Stripe from "stripe";
import { setSitePlanStatus } from "./sites";
import { planForPrice, stripeClient } from "./stripe";
import type { Site } from "./types";

/** Subscriptions that still serve a live site. "canceled" and the like mean the plan has ended. */
const LIVE: Stripe.Subscription.Status[] = ["active", "trialing", "past_due"];

/** The site's newest Stripe subscription (checkout tags it with the site's slug), or null. */
export async function siteSubscription(slug: string): Promise<Stripe.Subscription | null> {
  const res = await stripeClient().subscriptions.search({ query: `metadata['site']:'${slug.replace(/'/g, "")}'`, limit: 10 });
  return res.data.sort((a, b) => b.created - a.created)[0] ?? null;
}

/**
 * Brings the site's plan and live/ended state in line with Stripe (after a plan change or a
 * cancellation in the billing portal). Sites without a subscription we can find are left alone.
 */
export async function syncSiteBilling(site: Site): Promise<void> {
  if (site.source === "demo" || (site.status !== "active" && site.status !== "cancelled")) return;
  const sub = await siteSubscription(site.slug);
  if (!sub) return;
  const price = sub.items.data[0]?.price?.id;
  const plan = (price && (await planForPrice(price))) || site.plan || "site";
  await setSitePlanStatus(site.id, plan, LIVE.includes(sub.status) ? "active" : "cancelled");
}

/** A Stripe billing portal link for the site's owner: card, invoices, plan changes, cancel. */
export async function billingPortalUrl(site: Site, returnUrl: string): Promise<string | null> {
  const sub = await siteSubscription(site.slug);
  if (!sub) return null;
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const session = await stripeClient().billingPortal.sessions.create({ customer, return_url: returnUrl });
  return session.url;
}
