import { NextResponse, type NextRequest } from "next/server";
import { logEvent, readAdminLinkToken, startAdmin } from "@/lib/admin";

/** The emailed sign-in link: /admin/auth?t=<signed token, 15 minutes>. */
export async function GET(request: NextRequest) {
  const email = readAdminLinkToken(request.nextUrl.searchParams.get("t") ?? undefined);
  if (email) {
    await startAdmin(email);
    await logEvent({ kind: "sign_in", summary: "Signed in to admin", actor: email });
  }
  const res = NextResponse.redirect(new URL(email ? "/admin" : "/admin/login?link=expired", request.url), 303);
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
