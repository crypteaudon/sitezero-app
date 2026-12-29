import "server-only";
import { after } from "next/server";
import { logEvent, notifyTeam } from "./admin";
import { siteSubscription } from "./billing";
import { refreshSaasSubscription, saasSubscription } from "./ghl-api";
import { PLANS, TEXTING_PLANS } from "./plans";
import { getSiteForDashboard, setSitePlanStatus } from "./sites";
import { planPrice, stripeClient } from "./stripe";
import { startTextingOnboarding } from "./texting";
import type { PlanId, Site } from "./types";

const RANK: Record<PlanId, number> = { site: 0, leads: 1, ai: 2 };

export type PlanChangeResult = { ok: true; message: string } | { ok: false; message: string };

/**
 * Switches a live site to another plan in one step, from our dashboard:
 *   1. Stripe: the subscription moves to the new plan's price (same monthly/yearly period).
 *      Upgrades charge the difference for the rest of this period now and only apply once that
 *      payment goes through; downgrades apply now and the unused part is credited to the next bill.
 *   2. GoHighLevel: asked to re-read the subscription so the account's features follow.
 *   3. Our site record, and texting setup when moving onto a plan that texts.
 */
export async function changePlan(site: Site, plan: PlanId, actor = "owner"): Promise<PlanChangeResult> {
  if (site.status !== "active") return { ok: false, message: "Your plan has ended. Choose a plan to put your site live again." };
  if (site.plan === plan) return { ok: false, message: "You're already on that plan." };
  const sub = await siteSubscription(site.slug);
  if (!sub || !["active", "trialing", "past_due"].includes(sub.status)) {
    return { ok: false, message: "We couldn't find your subscription. Email support@mysitezero.com and we'll switch it for you." };
  }
  if (sub.status === "past_due") return { ok: false, message: "Your last payment didn't go through. Update your card under Manage billing, then switch plans." };
  const item = sub.items.data[0];
  const period = item?.price?.recurring?.interval === "year" ? "yearly" : "monthly";
  const price = await planPrice(plan, period);
  const upgrade = RANK[plan] > RANK[site.plan ?? "site"];

  try {
    const updated = await stripeClient().subscriptions.update(sub.id, {
      items: [{ id: item.id, price }],
      proration_behavior: upgrade ? "always_invoice" : "create_prorations",
      payment_behavior: upgrade ? "pending_if_incomplete" : "allow_incomplete",
      metadata: { ...sub.metadata, plan },
    });
    if (updated.pending_update) {
      return { ok: false, message: "Your card was declined, so your plan didn't change. Update your card under Manage billing and try again." };
    }
  } catch (err) {
    console.error("plan change (stripe):", err);
    const msg = err instanceof Error && /card|payment/i.test(err.message) ? "Your card was declined, so your plan didn't change. Update your card under Manage billing and try again." : "We couldn't change your plan just now. Try again in a minute, or email support@mysitezero.com.";
    return { ok: false, message: msg };
  }

  await setSitePlanStatus(site.id, plan, "active");
  const name = PLANS.find((p) => p.id === plan)?.name ?? plan;
  const from = PLANS.find((p) => p.id === site.plan)?.name ?? site.plan ?? "none";
  await logEvent({ site, kind: "plan_change", summary: `Plan changed from ${from} to ${name}`, actor });

  // GoHighLevel and texting setup run after the reply, so the owner isn't kept waiting.
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  after(async () => {
    if (site.ghlLocationId) {
      const ghl = await syncGhlPlan(site.ghlLocationId, sub.id, customer, price);
      await logEvent({ site, kind: "plan_change", summary: `GoHighLevel plan ${ghl.ok ? "confirmed" : "not confirmed"} (${ghl.detail})`, actor: "system" });
      if (!ghl.ok) {
        await notifyTeam({
          kind: "info",
          site,
          title: `Check ${site.business.name}'s plan in GoHighLevel`,
          lines: [
            `${site.business.name} switched from ${from} to ${name} on the dashboard. Stripe is updated.`,
            `GoHighLevel didn't confirm the change (${ghl.detail}). In the agency view, open SaaS Configurator → sub-account ${site.ghlLocationId} and check its plan is ${name}.`,
          ],
        });
      }
    }
    const fresh = await getSiteForDashboard(site.id);
    if (fresh && TEXTING_PLANS.includes(plan)) await startTextingOnboarding(fresh).catch((e) => console.error("texting onboarding:", e));
  });

  return {
    ok: true,
    message: upgrade
      ? `You're on ${name}. Any difference for the rest of this billing period was charged to your card on file.${TEXTING_PLANS.includes(plan) && !TEXTING_PLANS.includes(site.plan ?? "site") ? " Next: texting setup, just below." : ""}`
      : `You're on ${name}. The unused part of your old plan comes off your next bill.`,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GoHighLevel's record of the account's current Stripe price. */
async function ghlPrice(locationId: string): Promise<string | null> {
  const res = await saasSubscription(locationId);
  const data = (res.data as { data?: { priceId?: string } } | null)?.data;
  return data?.priceId ?? null;
}

/**
 * Waits for GoHighLevel to pick up the new price from Stripe (it listens for subscription
 * changes). If it hasn't after ~20s, asks it to re-read the subscription, then checks again.
 */
async function syncGhlPlan(locationId: string, subscriptionId: string, customerId: string, price: string): Promise<{ ok: boolean; detail: string }> {
  for (let i = 0; i < 4; i++) {
    await sleep(5000);
    if ((await ghlPrice(locationId)) === price) return { ok: true, detail: `followed Stripe in ~${(i + 1) * 5}s` };
  }
  const res = await refreshSaasSubscription(locationId, subscriptionId, customerId);
  await sleep(5000);
  const now = await ghlPrice(locationId);
  if (now === price) return { ok: true, detail: "after refresh" };
  return { ok: false, detail: `GoHighLevel still shows price ${now ?? "unknown"}; refresh ${res.ok ? "queued" : res.status || "failed"}` };
}
