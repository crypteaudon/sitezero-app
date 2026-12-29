import { NextResponse } from "next/server";
import { getSiteBySlug } from "@/lib/sites";
import { siteUrl } from "@/lib/urls";

/** Whether a claimed site is live yet (polled by the after-payment page). */
export async function GET(_req: Request, ctx: RouteContext<"/api/sites/[slug]/status">) {
  const { slug } = await ctx.params;
  const site = await getSiteBySlug(slug);
  if (!site || site.source === "demo") return NextResponse.json({ live: false }, { status: 404 });
  const live = site.status === "active";
  return NextResponse.json(
    { live, url: live ? siteUrl(site) : null, plan: live ? (site.plan ?? null) : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
