import "server-only";
import Stripe from "stripe";
import { hasSupabase } from "./config";
import { db } from "./sites";
import { planProductIds, planProducts, stripeClient } from "./stripe";
import { PLANS } from "./plans";
import type { PlanId } from "./types";

/**
 * Discount codes. The codes themselves live in Stripe (a coupon plus a customer-facing promotion
 * code); we record which code each checkout used and what it took off, on claim_intents.
 *
 * Managing codes from the admin panel needs the restricted Stripe key to have Coupons and
 * Promotion codes set to Write. Without that, codes still work at checkout; the admin page says
 * which permission is missing.
 */

/** Cookie that carries a ?code= link from any page to the claim page. */
export const CODE_COOKIE = "sz_code";
const CODE_RE = /^[A-Z0-9][A-Z0-9_-]{1,39}$/;

export function normalizeCode(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const code = v.trim().toUpperCase();
  return CODE_RE.test(code) ? code : null;
}

export type StripeResult<T> = { ok: true; data: T } | { ok: false; error: string; permission?: boolean };

const PERMISSION_HELP =
  "Stripe refused: the SiteZero key can't manage discounts yet. In Stripe, open Developers → API keys, edit the restricted key, set Coupons and Promotion codes to Write, and save.";

function fail(err: unknown): { ok: false; error: string; permission?: boolean } {
  const e = err as { type?: string; message?: string; code?: string };
  if (e?.type === "StripePermissionError" || err instanceof Stripe.errors.StripePermissionError) return { ok: false, permission: true, error: PERMISSION_HELP };
  if (e?.code === "resource_already_exists") return { ok: false, error: "That code already exists. Pick a different one." };
  return { ok: false, error: e?.message ?? "Stripe error" };
}

export interface DiscountCode {
  id: string;
  code: string;
  active: boolean;
  label: string;
  timesRedeemed: number;
  maxRedemptions: number | null;
  expiresAt: string | null;
  firstTimeOnly: boolean;
  plansOnly: boolean;
  /** Plans the code works on; null = every plan. */
  plans: PlanId[] | null;
  createdAt: string;
  /** The coupon behind the code, for the edit form */
  kind: "percent" | "amount";
  value: number;
  duration: "once" | "repeating" | "forever";
  months: number | null;
}

const ALL_PLANS: PlanId[] = ["site", "leads", "ai"];

/** The plans a coupon is limited to, or null when it works on every plan. */
function couponPlans(coupon: Stripe.Coupon | null, products: Partial<Record<PlanId, string>>): PlanId[] | null {
  const limited = coupon?.applies_to?.products ?? [];
  if (!limited.length) return null;
  const plans = ALL_PLANS.filter((p) => products[p] && limited.includes(products[p]!));
  return plans.length && plans.length < ALL_PLANS.length ? plans : null;
}

/** "Site + Leads only", "Site or Site + AI only". */
export function plansLabel(plans: PlanId[]): string {
  const names = plans.map((p) => PLANS.find((x) => x.id === p)?.name ?? p);
  return `${names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names[0]} only`;
}

/** "20% off for 3 months", "$50 off the first payment". */
export function describeCoupon(c: Pick<Stripe.Coupon, "percent_off" | "amount_off" | "duration" | "duration_in_months">): string {
  const off = c.percent_off != null ? `${c.percent_off}% off` : `$${((c.amount_off ?? 0) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} off`;
  if (c.duration === "forever") return `${off} every payment`;
  if (c.duration === "repeating") return `${off} for ${c.duration_in_months} month${c.duration_in_months === 1 ? "" : "s"}`;
  return `${off} the first payment`;
}

const prior = (p: Stripe.PromotionCode) => Number(p.metadata?.prior_uses ?? 0) || 0;

function toCode(p: Stripe.PromotionCode, products: Partial<Record<PlanId, string>> = {}): DiscountCode {
  const coupon = typeof p.promotion.coupon === "object" ? p.promotion.coupon : null;
  return {
    id: p.id,
    code: p.code,
    active: p.active,
    label: coupon ? describeCoupon(coupon) : "Discount",
    // Uses before an edit (the edit made a new Stripe code) count too.
    timesRedeemed: p.times_redeemed + prior(p),
    maxRedemptions: p.max_redemptions != null ? p.max_redemptions + prior(p) : null,
    expiresAt: p.expires_at ? new Date(p.expires_at * 1000).toISOString() : null,
    firstTimeOnly: p.restrictions.first_time_transaction,
    plansOnly: Boolean(coupon?.applies_to?.products?.length),
    plans: couponPlans(coupon, products),
    createdAt: new Date(p.created * 1000).toISOString(),
    kind: coupon?.percent_off != null ? "percent" : "amount",
    value: coupon?.percent_off != null ? coupon.percent_off : (coupon?.amount_off ?? 0) / 100,
    duration: (coupon?.duration as DiscountCode["duration"] | undefined) ?? "once",
    months: coupon?.duration_in_months ?? null,
  };
}

export async function listCodes(): Promise<StripeResult<DiscountCode[]>> {
  try {
    const out: DiscountCode[] = [];
    const products = await planProducts();
    for await (const p of stripeClient().promotionCodes.list({ limit: 100, expand: ["data.promotion.coupon.applies_to"] })) {
      // Deleted codes stay in Stripe (it can't delete promotion codes), switched off and marked.
      if (p.metadata?.deleted === "true") continue;
      out.push(toCode(p, products));
      if (out.length >= 300) break;
    }
    return { ok: true, data: out };
  } catch (err) {
    return fail(err);
  }
}

/** An active, unexpired code by its text, or null. Never throws. */
/** `free`: 100% off every payment (comp and test codes), so checkout needs no card. */
export async function findActiveCode(code: string): Promise<{ id: string; code: string; label: string; free: boolean; plans: PlanId[] | null } | null> {
  try {
    const res = await stripeClient().promotionCodes.list({ code, active: true, limit: 1, expand: ["data.promotion.coupon.applies_to"] });
    const p = res.data[0];
    if (!p) return null;
    if (p.expires_at && p.expires_at * 1000 < Date.now()) return null;
    if (p.max_redemptions != null && p.times_redeemed >= p.max_redemptions) return null;
    const coupon = typeof p.promotion.coupon === "object" ? p.promotion.coupon : null;
    if (coupon && !coupon.valid) return null;
    const free = Boolean(coupon && coupon.percent_off === 100 && coupon.duration === "forever");
    const plans = coupon?.applies_to?.products?.length ? couponPlans(coupon, await planProducts()) : null;
    return { id: p.id, code: p.code, label: coupon ? describeCoupon(coupon) : "Discount", free, plans };
  } catch (err) {
    console.error("findActiveCode:", err);
    return null;
  }
}

export interface NewCode {
  code: string;
  kind: "percent" | "amount";
  value: number;
  duration: "once" | "repeating" | "forever";
  months?: number;
  plansOnly: boolean;
  /** Limit the code to these plans (setup fee never included). Empty or all three: every plan. */
  plans?: PlanId[];
  maxRedemptions?: number;
  expiresAt?: Date;
  firstTimeOnly: boolean;
  /** Uses of the code this one replaced (edits), so counts and limits carry over */
  priorUses?: number;
}

export async function createCode(n: NewCode): Promise<StripeResult<DiscountCode>> {
  const s = stripeClient();
  let couponId: string | null = null;
  try {
    const specific = n.plans?.length && n.plans.length < ALL_PLANS.length ? n.plans : null;
    let products: string[] = [];
    if (specific) {
      const byPlan = await planProducts();
      products = specific.map((p) => byPlan[p]).filter((x): x is string => Boolean(x));
      if (products.length !== specific.length) return { ok: false, error: "Couldn't find those plans in Stripe, so the code can't be limited to them." };
    } else if (n.plansOnly) {
      products = await planProductIds();
      if (products.length === 0) return { ok: false, error: "Couldn't find the plan products in Stripe, so the code can't be limited to plans." };
    }
    const coupon = await s.coupons.create({
      name: n.code,
      ...(n.kind === "percent" ? { percent_off: n.value } : { amount_off: Math.round(n.value * 100), currency: "usd" }),
      duration: n.duration,
      ...(n.duration === "repeating" ? { duration_in_months: n.months ?? 1 } : {}),
      ...(products.length ? { applies_to: { products } } : {}),
      metadata: { source: "sitezero-admin" },
    });
    couponId = coupon.id;
    const promo = await s.promotionCodes.create({
      promotion: { type: "coupon", coupon: coupon.id },
      code: n.code,
      ...(n.maxRedemptions ? { max_redemptions: n.maxRedemptions } : {}),
      ...(n.expiresAt ? { expires_at: Math.floor(n.expiresAt.getTime() / 1000) } : {}),
      ...(n.firstTimeOnly ? { restrictions: { first_time_transaction: true } } : {}),
      metadata: { source: "sitezero-admin", ...(n.priorUses ? { prior_uses: String(n.priorUses) } : {}) },
      expand: ["promotion.coupon.applies_to"],
    });
    return { ok: true, data: toCode(promo, specific ? await planProducts() : {}) };
  } catch (err) {
    if (couponId) await s.coupons.del(couponId).catch(() => {});
    return fail(err);
  }
}

export async function setCodeActive(id: string, active: boolean): Promise<StripeResult<null>> {
  try {
    await stripeClient().promotionCodes.update(id, { active });
    return { ok: true, data: null };
  } catch (err) {
    return fail(err);
  }
}

async function retrieveCode(id: string): Promise<Stripe.PromotionCode> {
  return stripeClient().promotionCodes.retrieve(id, { expand: ["promotion.coupon.applies_to"] });
}

const couponIdOf = (p: Stripe.PromotionCode) => (typeof p.promotion.coupon === "string" ? p.promotion.coupon : p.promotion.coupon?.id) ?? null;

/**
 * Deletes a code. Stripe can't delete promotion codes, so the code is switched off for good,
 * marked deleted (hidden from the list) and its coupon deleted. Customers already paying with it
 * keep their discount; nobody new can use it.
 */
export async function deleteCode(id: string): Promise<StripeResult<{ code: string }>> {
  try {
    const p = await retrieveCode(id);
    await stripeClient().promotionCodes.update(id, { active: false, metadata: { ...p.metadata, deleted: "true" } });
    const coupon = couponIdOf(p);
    if (coupon) await stripeClient().coupons.del(coupon).catch((err) => console.error("coupon delete:", err));
    return { ok: true, data: { code: p.code } };
  } catch (err) {
    return fail(err);
  }
}

/**
 * Changes a code. Stripe can't change a code's amount, plans or limits, so this makes a new one
 * with the changes (the same code text works again) and deletes the old one. The use limit counts
 * uses of the old code, and an off code stays off.
 */
export async function replaceCode(id: string, n: NewCode): Promise<StripeResult<DiscountCode>> {
  let old: Stripe.PromotionCode;
  try {
    old = await retrieveCode(id);
  } catch (err) {
    return fail(err);
  }
  const used = old.times_redeemed + prior(old);
  let maxRedemptions = n.maxRedemptions;
  if (maxRedemptions) {
    maxRedemptions -= used;
    if (maxRedemptions < 1) return { ok: false, error: `${old.code} has already been used ${used} time${used === 1 ? "" : "s"}. Set the use limit higher, or leave it blank.` };
  }
  // The same code text can't be active twice, so switch the old one off first.
  if (old.active) {
    try {
      await stripeClient().promotionCodes.update(id, { active: false });
    } catch (err) {
      return fail(err);
    }
  }
  const made = await createCode({ ...n, maxRedemptions, priorUses: used });
  if (!made.ok) {
    if (old.active) await stripeClient().promotionCodes.update(id, { active: true }).catch(() => {});
    return made;
  }
  if (!old.active) await setCodeActive(made.data.id, false);
  await stripeClient()
    .promotionCodes.update(id, { metadata: { ...old.metadata, deleted: "true", replaced_by: made.data.id } })
    .catch((err) => console.error("mark replaced:", err));
  const coupon = couponIdOf(old);
  if (coupon) await stripeClient().coupons.del(coupon).catch((err) => console.error("coupon delete:", err));
  return { ok: true, data: { ...made.data, active: old.active } };
}

/** Remembers which Stripe checkout a claim started, so its discount can be read after payment. */
export async function saveClaimSession(claimId: string, sessionId: string): Promise<void> {
  if (!hasSupabase()) return;
  const { error } = await db().from("claim_intents").update({ stripe_session_id: sessionId }).eq("id", claimId);
  if (error) console.error("claim session save:", error.message);
}

/**
 * Reads a paid checkout's discount from Stripe and stores it on the claim. Safe to call more
 * than once (the welcome page and go-live both call it). Never throws.
 */
export async function syncClaimDiscount(ref: { claimId?: string; sessionId?: string }): Promise<void> {
  if (!hasSupabase()) return;
  try {
    let sessionId = ref.sessionId ?? null;
    if (!sessionId && ref.claimId) {
      const { data } = await db().from("claim_intents").select("stripe_session_id").eq("id", ref.claimId).maybeSingle();
      sessionId = data?.stripe_session_id ?? null;
    }
    if (!sessionId) return;
    const s = await stripeClient().checkout.sessions.retrieve(sessionId, { expand: ["total_details.breakdown"] });
    if (s.status !== "complete") return;
    const claimId = ref.claimId ?? s.client_reference_id ?? (s.metadata?.claim as string | undefined);
    if (!claimId) return;
    const discounts = s.total_details?.breakdown?.discounts ?? [];
    const amount = discounts.reduce((sum, d) => sum + d.amount, 0) / 100;
    let code: string | null = null;
    const promo = discounts[0]?.discount.promotion_code;
    if (promo) code = typeof promo === "string" ? (await stripeClient().promotionCodes.retrieve(promo)).code : promo.code;
    else if (discounts[0]) code = discounts[0].discount.source?.coupon ? "(coupon)" : null;
    const { error } = await db()
      .from("claim_intents")
      .update({ stripe_session_id: sessionId, discount_code: code, discount_amount: code ? amount : null, amount_total: (s.amount_total ?? 0) / 100 })
      .eq("id", claimId);
    if (error) console.error("claim discount save:", error.message);
  } catch (err) {
    console.error("syncClaimDiscount:", err);
  }
}

export interface CodeUse {
  claimId: string;
  code: string;
  email: string;
  siteSlug: string;
  plan: string;
  period: string;
  discount: number;
  total: number | null;
  paidAt: string | null;
  createdAt: string;
}

/** Checkouts that used a code, newest first. */
export async function listCodeUses(code?: string): Promise<CodeUse[]> {
  if (!hasSupabase()) return [];
  let q = db().from("claim_intents").select("*").not("discount_code", "is", null).order("created_at", { ascending: false }).limit(300);
  if (code) q = q.eq("discount_code", code);
  const { data, error } = await q;
  if (error) throw new Error(`Supabase: ${error.message}`);
  return (data ?? []).map((r) => ({
    claimId: r.id,
    code: r.discount_code,
    email: r.email,
    siteSlug: r.site_slug,
    plan: r.plan,
    period: r.period,
    discount: Number(r.discount_amount ?? 0),
    total: r.amount_total == null ? null : Number(r.amount_total),
    paidAt: r.fulfilled_at,
    createdAt: r.created_at,
  }));
}
