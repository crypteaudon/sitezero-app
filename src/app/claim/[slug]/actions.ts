"use server";

import { checkoutUrl, type BillingPeriod } from "@/lib/checkout";
import { isPlanId, PLANS } from "@/lib/plans";
import { createEmbeddedCheckout, hasEmbeddedCheckout } from "@/lib/stripe";
import { APP_ORIGIN } from "@/lib/urls";
import { checkClaimToken, getSiteBySlug, recordClaimIntent } from "@/lib/sites";

export interface ClaimState {
  status: "idle" | "redirect" | "checkout" | "error";
  message?: string;
  url?: string;
  /** Embedded Stripe checkout: the session's client secret. */
  clientSecret?: string;
  summary?: string;
}

/**
 * Saves the claim (plan, billing period, email) and returns the GoHighLevel checkout link.
 * When checkout creates the customer's account, our webhook matches it to this claim by email
 * and puts the site live (see /api/ghl/webhook).
 */
export async function chooseClaimPlan(_prev: ClaimState, form: FormData): Promise<ClaimState> {
  const slug = String(form.get("slug") ?? "");
  const plan = form.get("plan");
  const period: BillingPeriod = form.get("period") === "yearly" ? "yearly" : "monthly";
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const doneForYou = form.get("doneForYou") === "on";
  const token = String(form.get("t") ?? "") || undefined;

  if (!isPlanId(plan)) return { status: "error", message: "Choose a plan to continue." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) {
    return { status: "error", message: "Enter the email you'll use to sign in to your account." };
  }
  const site = await getSiteBySlug(slug);
  if (!site || site.source === "demo") return { status: "error", message: "We couldn't find this site." };
  if (site.status === "active") return { status: "error", message: "This site is already live." };

  const outbound = await checkClaimToken(slug, token);
  const id = await recordClaimIntent({ slug, plan, period, email, doneForYou, outbound });
  const fallback = checkoutUrl(plan, period, { email, reference: id });

  if (hasEmbeddedCheckout()) {
    const chosen = PLANS.find((p) => p.id === plan)!;
    const setupFee = doneForYou && !outbound ? chosen.setup : 0;
    try {
      const clientSecret = await createEmbeddedCheckout({
        plan,
        period,
        email,
        claimId: id,
        slug,
        businessName: site.business.name,
        setupFee,
        returnUrl: `${APP_ORIGIN}/claim/${slug}/welcome?session_id={CHECKOUT_SESSION_ID}`,
      });
      const price = period === "yearly" ? `$${(chosen.monthly * 10).toLocaleString("en-US")}/year` : `$${chosen.monthly}/month`;
      return {
        status: "checkout",
        clientSecret,
        url: fallback,
        summary: `${chosen.name} · ${price}${setupFee ? ` + $${setupFee} setup` : ""}`,
      };
    } catch (err) {
      console.error("embedded checkout failed, using the Stripe page:", err);
    }
  }
  return { status: "redirect", url: fallback };
}
