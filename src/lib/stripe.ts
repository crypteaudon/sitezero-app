import "server-only";
import Stripe from "stripe";
import { checkoutUrl, type BillingPeriod } from "./checkout";
import type { PlanId } from "./types";

/**
 * Stripe, for the checkout form embedded on our claim page.
 *
 * STRIPE_SECRET_KEY is a restricted key (Checkout Sessions, Customers, Coupons, Promotion codes and
 * Customer portal and Subscriptions write; Prices, Products, Payment Links read). The prices are the ones GoHighLevel's SaaS Configurator
 * created: buying one makes GoHighLevel create the customer's account, exactly as its own
 * sale link does.
 */
let client: Stripe | null = null;

export function hasEmbeddedCheckout(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
}

export function stripeClient(): Stripe {
  return stripe();
}

function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY, { appInfo: { name: "SiteZero" } });
  return client;
}

const priceCache = new Map<string, string>();

/**
 * The Stripe price behind a plan's GoHighLevel sale link. Read from the payment link itself, so
 * it always matches what GoHighLevel sells. Override with STRIPE_PRICE_<PLAN>_<PERIOD>.
 */
export async function planPrice(plan: PlanId, period: BillingPeriod): Promise<string> {
  const key = `${plan}:${period}`;
  const override = process.env[`STRIPE_PRICE_${plan.toUpperCase()}_${period.toUpperCase()}`];
  if (override) return override;
  const cached = priceCache.get(key);
  if (cached) return cached;

  const linkUrl = checkoutUrl(plan, period, { email: "x@example.com", reference: "x" }).split("?")[0];
  for await (const link of stripe().paymentLinks.list({ active: true, limit: 100 })) {
    if (link.url !== linkUrl) continue;
    const items = await stripe().paymentLinks.listLineItems(link.id, { limit: 5 });
    const price = items.data.find((i) => i.price?.recurring)?.price?.id;
    if (price) {
      priceCache.set(key, price);
      return price;
    }
  }
  throw new Error(`No Stripe price found for ${key}`);
}

/** The Stripe products behind every plan (monthly and yearly), so a discount can be limited to plans. */
export async function planProductIds(): Promise<string[]> {
  const ids = new Set<string>();
  for (const plan of ["site", "leads", "ai"] as PlanId[]) {
    for (const period of ["monthly", "yearly"] as BillingPeriod[]) {
      try {
        const price = await stripe().prices.retrieve(await planPrice(plan, period));
        ids.add(typeof price.product === "string" ? price.product : price.product.id);
      } catch (err) {
        console.error(`plan product ${plan}/${period}:`, err);
      }
    }
  }
  return [...ids];
}

/** Each plan's Stripe product (monthly and yearly prices share it). */
export async function planProducts(): Promise<Partial<Record<PlanId, string>>> {
  const out: Partial<Record<PlanId, string>> = {};
  for (const plan of ["site", "leads", "ai"] as PlanId[]) {
    try {
      const price = await stripe().prices.retrieve(await planPrice(plan, "monthly"));
      out[plan] = typeof price.product === "string" ? price.product : price.product.id;
    } catch (err) {
      console.error(`plan product ${plan}:`, err);
    }
  }
  return out;
}

/** Which plan a Stripe price belongs to (monthly or yearly), or null for anything else. */
export async function planForPrice(priceId: string): Promise<PlanId | null> {
  for (const plan of ["site", "leads", "ai"] as PlanId[]) {
    for (const period of ["monthly", "yearly"] as BillingPeriod[]) {
      try {
        if ((await planPrice(plan, period)) === priceId) return plan;
      } catch {
        // That plan has no price for this period; keep looking.
      }
    }
  }
  return null;
}

/** Starts an embedded checkout and returns the session id and the client secret for the form. */
export async function createEmbeddedCheckout(opts: {
  plan: PlanId;
  period: BillingPeriod;
  email: string;
  claimId: string;
  slug: string;
  businessName: string;
  setupFee: number;
  returnUrl: string;
  /** A Stripe promotion code id to apply up front (from a ?code= link). Otherwise buyers can type one. */
  promotionCodeId?: string | null;
  /** The code makes every payment $0 (comp or test account): don't ask for a card. */
  freeForever?: boolean;
}): Promise<{ id: string; clientSecret: string }> {
  const price = await planPrice(opts.plan, opts.period);
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [{ price, quantity: 1 }];
  if (opts.setupFee > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(opts.setupFee * 100),
        product_data: { name: "Done-for-you setup (one time)" },
      },
    });
  }
  // The SiteZero app names the new account after the Stripe customer, so give Stripe the
  // business name up front (otherwise it's the cardholder's name, or "null" on a $0 checkout).
  const customer = await customerFor(opts.email, opts.businessName, opts.slug);
  const session = await stripe().checkout.sessions.create({
    ui_mode: "embedded_page",
    mode: "subscription",
    line_items: lineItems,
    ...(customer ? { customer, customer_update: { name: "never" as const } } : { customer_email: opts.email }),
    client_reference_id: opts.claimId,
    return_url: opts.returnUrl,
    metadata: { site: opts.slug, claim: opts.claimId, plan: opts.plan },
    subscription_data: { metadata: { site: opts.slug, claim: opts.claimId }, description: `SiteZero website for ${opts.businessName}` },
    ...(opts.promotionCodeId ? { discounts: [{ promotion_code: opts.promotionCodeId }] } : { allow_promotion_codes: true }),
    ...(opts.freeForever && opts.setupFee === 0 ? { payment_method_collection: "if_required" as const } : {}),
  });
  if (!session.client_secret) throw new Error("Stripe returned no client secret");
  return { id: session.id, clientSecret: session.client_secret };
}

/** The Stripe customer for this email, named after the business. Null if Stripe won't allow it. */
async function customerFor(email: string, businessName: string, slug: string): Promise<string | null> {
  try {
    const s = stripe();
    const found = (await s.customers.list({ email, limit: 1 })).data[0];
    if (found) {
      if (found.name !== businessName) await s.customers.update(found.id, { name: businessName, metadata: { site: slug } });
      return found.id;
    }
    return (await s.customers.create({ email, name: businessName, metadata: { site: slug } })).id;
  } catch (err) {
    console.error("stripe customer:", err);
    return null;
  }
}

/** Whether a checkout session finished paying (for the page buyers return to). */
export async function checkoutStatus(sessionId: string): Promise<"complete" | "open" | "expired" | "unknown"> {
  try {
    const s = await stripe().checkout.sessions.retrieve(sessionId);
    return (s.status as "complete" | "open" | "expired") ?? "unknown";
  } catch {
    return "unknown";
  }
}

/** True when this checkout paid for this site's plan within the last day (signs the buyer in once). */
export async function isFreshClaimCheckout(sessionId: string, slug: string): Promise<boolean> {
  try {
    const s = await stripe().checkout.sessions.retrieve(sessionId);
    const fresh = Date.now() / 1000 - s.created < 24 * 60 * 60;
    return s.status === "complete" && s.mode === "subscription" && s.metadata?.site === slug && fresh;
  } catch {
    return false;
  }
}

/** One-time payment for a new domain, at cost. Returns the embedded form's client secret. */
export async function createDomainCheckout(opts: { domain: string; price: number; email: string | null; siteId: string; slug: string; returnUrl: string; contact: string }): Promise<{ id: string; clientSecret: string }> {
  const session = await stripe().checkout.sessions.create({
    ui_mode: "embedded_page",
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(opts.price * 100),
          product_data: { name: `Domain: ${opts.domain} (1 year, at cost)`, description: "Registered in your name. Non-refundable once registered." },
        },
      },
    ],
    ...(opts.email ? { customer_email: opts.email } : {}),
    client_reference_id: opts.siteId,
    return_url: opts.returnUrl,
    // The registrant's details live here (private to Stripe), not on the site record.
    metadata: { kind: "domain", site: opts.slug, domain: opts.domain, price: String(opts.price), contact: opts.contact },
    payment_intent_data: { description: `Domain ${opts.domain} for ${opts.slug}`, metadata: { kind: "domain", site: opts.slug, domain: opts.domain } },
  });
  if (!session.client_secret) throw new Error("Stripe returned no client secret");
  return { id: session.id, clientSecret: session.client_secret };
}

/** A domain checkout: whether it was paid, how much (USD), and its metadata. */
export async function domainCheckout(sessionId: string): Promise<{ paid: boolean; amount: number; expired: boolean; metadata: Record<string, string> }> {
  const s = await stripe().checkout.sessions.retrieve(sessionId);
  return {
    paid: s.status === "complete" && s.payment_status === "paid",
    amount: (s.amount_total ?? 0) / 100,
    expired: s.status === "expired",
    metadata: (s.metadata ?? {}) as Record<string, string>,
  };
}
