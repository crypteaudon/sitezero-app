"use server";

import { cookies } from "next/headers";
import { checkoutUrl, type BillingPeriod } from "@/lib/checkout";
import { CODE_COOKIE, findActiveCode, normalizeCode, plansLabel, saveClaimSession } from "@/lib/discounts";
import { isPlanId, PLANS } from "@/lib/plans";
import { createEmbeddedCheckout, hasEmbeddedCheckout, isFreshClaimCheckout } from "@/lib/stripe";
import { passwordProblem, setOwnerPassword } from "@/lib/owner-password";
import { APP_ORIGIN } from "@/lib/urls";
import { checkClaimToken, getOwnerEmail, getSiteBySlug, recordClaimIntent } from "@/lib/sites";

export interface ClaimState {
  status: "idle" | "redirect" | "checkout" | "error";
  message?: string;
  url?: string;
  /** Embedded Stripe checkout: the session's client secret. */
  clientSecret?: string;
  summary?: string;
  /** A code typed on the claim page that Stripe doesn't recognize. */
  codeError?: string;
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
    // The code field is prefilled from a ?code= link (kept in a cookie). A typed code that doesn't
    // work stops here so the buyer can fix it; a link code that has expired is quietly skipped.
    const linkSource = form.get("codeSource") !== "typed";
    const entered = form.has("code") ? normalizeCode(form.get("code")) : normalizeCode((await cookies()).get(CODE_COOKIE)?.value);
    const promo = entered ? await findActiveCode(entered) : null;
    const raw = String(form.get("code") ?? "").trim();
    if (!linkSource && raw && !entered) return { status: "error", codeError: "Codes are letters and numbers only.", message: "Check the discount code, or clear it to continue." };
    const typed = linkSource ? null : entered;
    if (typed && !promo) return { status: "error", codeError: `${typed} isn't a valid code, or it has expired.`, message: `${typed} isn't a valid code, or it has expired. Check it, or clear it to continue.` };
    // A code for other plans: a typed code stops here with the plans it's for; a link code is skipped.
    const wrongPlan = Boolean(promo?.plans && !promo.plans.includes(plan));
    if (typed && wrongPlan && promo?.plans) {
      const forPlans = plansLabel(promo.plans).replace(/ only$/, "");
      return { status: "error", codeError: `${typed} works on ${forPlans} only.`, message: `${typed} works on ${forPlans} only. Pick that plan, or clear the code to continue.` };
    }
    const usable = wrongPlan ? null : promo;
    try {
      const { id: sessionId, clientSecret } = await createEmbeddedCheckout({
        plan,
        period,
        email,
        claimId: id,
        slug,
        businessName: site.business.name,
        setupFee,
        returnUrl: `${APP_ORIGIN}/claim/${slug}/welcome?session_id={CHECKOUT_SESSION_ID}`,
        promotionCodeId: usable?.id ?? null,
        freeForever: usable?.free ?? false,
      });
      await saveClaimSession(id, sessionId);
      const price = period === "yearly" ? `$${(chosen.monthly * 10).toLocaleString("en-US")}/year` : `$${chosen.monthly}/month`;
      return {
        status: "checkout",
        clientSecret,
        url: fallback,
        summary: `${chosen.name} · ${price}${setupFee ? ` + $${setupFee} setup` : ""}${usable ? ` · Code ${usable.code}: ${usable.label}` : ""}`,
      };
    } catch (err) {
      console.error("embedded checkout failed, using the Stripe page:", err);
    }
  }
  return { status: "redirect", url: fallback };
}

// ---- Optional password on the welcome page ------------------------------------

export interface WelcomePasswordState {
  status: "idle" | "saved" | "error";
  message?: string;
}

/**
 * "Create a password" right after paying. The Stripe checkout id on the welcome page proves the
 * purchase (paid, for this site, within a day), the same check that signs them in to the dashboard.
 */
export async function saveWelcomePassword(_prev: WelcomePasswordState, form: FormData): Promise<WelcomePasswordState> {
  const slug = String(form.get("slug") ?? "");
  const sid = String(form.get("sessionId") ?? "");
  const site = await getSiteBySlug(slug);
  if (!site || site.status !== "active" || !sid.startsWith("cs_") || !(await isFreshClaimCheckout(sid, slug)))
    return { status: "error", message: "This page has expired. Set a password from your dashboard instead, under Plan & billing." };
  const email = await getOwnerEmail(site.id);
  if (!email) return { status: "error", message: "We couldn't find your email yet. You can set a password from your dashboard later." };
  const pw = String(form.get("password") ?? "");
  const problem = passwordProblem(pw, email);
  if (problem) return { status: "error", message: problem };
  if (pw !== String(form.get("confirm") ?? "")) return { status: "error", message: "The two passwords don't match." };
  try {
    await setOwnerPassword(email, pw, site.business.name);
  } catch (err) {
    console.error("saveWelcomePassword:", err);
    return { status: "error", message: "Couldn't save your password. You can set one later from your dashboard." };
  }
  return { status: "saved", message: `Password saved. Next time, sign in at mysitezero.com/login with ${email} and your password.` };
}
