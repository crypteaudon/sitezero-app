import { NextResponse, type NextRequest } from "next/server";
import { startSession } from "@/lib/session";
import { getSiteBySlug } from "@/lib/sites";
import { isFreshClaimCheckout } from "@/lib/stripe";

/**
 * "Open your dashboard" on the page buyers land on after paying. The Stripe checkout id in their
 * URL proves the purchase (paid, for this site, within a day), so it signs them straight in.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/claim/[slug]/dashboard">) {
  const { slug } = await ctx.params;
  const sid = request.nextUrl.searchParams.get("session_id") ?? "";
  const site = await getSiteBySlug(slug);
  const ok = Boolean(site && site.status === "active" && sid.startsWith("cs_") && (await isFreshClaimCheckout(sid, slug)));
  if (ok && site) await startSession(site, "owner");
  const res = NextResponse.redirect(new URL(ok ? "/dashboard" : "/dashboard?link=invalid", request.url), 303);
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
