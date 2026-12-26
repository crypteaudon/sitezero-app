import type { PlanId } from "./types";

export type BillingPeriod = "monthly" | "yearly";

/**
 * GoHighLevel SaaS checkout links (Stripe Payment Links made by the SaaS Configurator).
 * Buying one creates the customer's GoHighLevel account with that plan. Override any of them
 * with an env var (e.g. CHECKOUT_LEADS_YEARLY) if a plan is recreated in GoHighLevel.
 */
const DEFAULT_LINKS: Record<PlanId, Record<BillingPeriod, string>> = {
  site: { monthly: "https://buy.stripe.com/aFa3cwdsygqYfYT6wG3sI0r", yearly: "https://buy.stripe.com/cNi14o6060s09Avf3c3sI0u" },
  leads: { monthly: "https://buy.stripe.com/6oU6oIagm6QobIDf3c3sI0w", yearly: "https://buy.stripe.com/aFa5kE0FMcaI5kf2gq3sI0y" },
  ai: { monthly: "https://buy.stripe.com/00weVe9cifmU8wr9IS3sI0A", yearly: "https://buy.stripe.com/aFabJ23RYcaI8wrg7g3sI0C" },
};

export function checkoutUrl(plan: PlanId, period: BillingPeriod, opts: { email: string; reference: string }): string {
  const override = process.env[`CHECKOUT_${plan.toUpperCase()}_${period.toUpperCase()}`];
  const url = new URL(override || DEFAULT_LINKS[plan][period]);
  // Stripe Payment Link parameters: fills in the email (so GoHighLevel's new account matches
  // the claim) and tags the payment with our claim id.
  url.searchParams.set("prefilled_email", opts.email);
  url.searchParams.set("client_reference_id", opts.reference);
  return url.toString();
}
