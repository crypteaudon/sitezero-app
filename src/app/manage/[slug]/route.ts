import { NextResponse, type NextRequest } from "next/server";
import { startSession } from "@/lib/session";
import { findSiteByManageToken } from "@/lib/sites";

/**
 * Owner link: /manage/<slug>?t=<private token> signs the owner in to their dashboard. Used
 * until every customer signs in through the SiteZero app, and for support.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/manage/[slug]">) {
  const { slug } = await ctx.params;
  const token = request.nextUrl.searchParams.get("t") ?? "";
  const site = await findSiteByManageToken(slug, token);
  if (site) await startSession(site, "owner");
  const res = NextResponse.redirect(new URL(site ? "/dashboard" : "/dashboard?link=invalid", request.url), 303);
  // The token is in this URL: keep it out of Referer headers and caches.
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
