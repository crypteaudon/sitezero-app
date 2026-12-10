"use server";

import { isPlanId } from "@/lib/plans";
import { checkClaimToken, getSiteBySlug, recordClaimIntent } from "@/lib/sites";

export interface ClaimState {
  status: "idle" | "saved" | "error";
  message?: string;
}

/**
 * Saves the chosen plan. Stripe Checkout is the next step and will replace this:
 * create a Checkout Session with the plan's price (+ setup fee unless waived) and redirect.
 */
export async function chooseClaimPlan(_prev: ClaimState, form: FormData): Promise<ClaimState> {
  const slug = String(form.get("slug") ?? "");
  const plan = form.get("plan");
  const doneForYou = form.get("doneForYou") === "on";
  const token = String(form.get("t") ?? "") || undefined;

  if (!isPlanId(plan)) return { status: "error", message: "Choose a plan to continue." };
  const site = await getSiteBySlug(slug);
  if (!site || site.source === "demo") return { status: "error", message: "We couldn't find this site." };

  const outbound = await checkClaimToken(slug, token);
  await recordClaimIntent({ slug, plan, doneForYou, outbound });
  return {
    status: "saved",
    message: "Your plan is saved. Checkout opens here soon; we'll email you a link to finish going live.",
  };
}
