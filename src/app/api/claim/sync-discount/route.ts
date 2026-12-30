import { NextResponse } from "next/server";
import { syncClaimDiscount } from "@/lib/discounts";

/**
 * Stores a paid checkout's discount on its claim. Called once by the after-payment page; the
 * go-live webhook does the same, so either one is enough. Only reads Stripe and updates the claim
 * the checkout itself names, so it is safe to call without signing in.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { sessionId?: unknown } | null;
  const sessionId = typeof body?.sessionId === "string" && /^cs_[A-Za-z0-9_]{10,200}$/.test(body.sessionId) ? body.sessionId : null;
  if (!sessionId) return NextResponse.json({ ok: false }, { status: 400 });
  await syncClaimDiscount({ sessionId });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
