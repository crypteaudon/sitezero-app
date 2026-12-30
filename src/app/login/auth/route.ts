import { NextResponse, type NextRequest } from "next/server";
import { readOwnerLinkToken } from "@/lib/owner-login";
import { startSession } from "@/lib/session";
import { getSiteForDashboard } from "@/lib/sites";

/** The emailed sign-in link: /login/auth?t=<signed token, 30 minutes>. Opens the dashboard. */
export async function GET(request: NextRequest) {
  const siteId = readOwnerLinkToken(request.nextUrl.searchParams.get("t") ?? undefined);
  const site = siteId ? await getSiteForDashboard(siteId) : null;
  if (site) await startSession(site, "owner");
  const res = NextResponse.redirect(new URL(site ? "/dashboard" : "/login?link=expired", request.url), 303);
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
