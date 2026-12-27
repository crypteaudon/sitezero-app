import { connection, NextResponse, type NextRequest } from "next/server";
import { exchangeCode, hasGhlOauth } from "@/lib/ghl-oauth";
import { APP_ORIGIN } from "@/lib/urls";

/**
 * Where GoHighLevel sends the agency after it installs (or reinstalls) the SiteZero Marketplace
 * app. Set this exact address as the app's redirect URL.
 */
export async function GET(request: NextRequest) {
  await connection();
  const code = request.nextUrl.searchParams.get("code");
  const page = (title: string, body: string, status = 200) =>
    new NextResponse(
      `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:Arial,sans-serif;max-width:520px;margin:15vh auto;padding:0 20px;color:#0B1B3F"><h1 style="font-size:24px">${title}</h1><p style="font-size:17px;line-height:1.5;color:#4A5878">${body}</p></body>`,
      { status, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  if (!hasGhlOauth()) return page("Not set up yet", "The app's client ID and secret aren't in Vercel yet.", 500);
  if (!code) return page("Missing code", "Start the install again from the app's install link.", 400);
  try {
    await exchangeCode(code, `${APP_ORIGIN}/api/ghl/oauth/callback`);
    return page("SiteZero is connected", "The SiteZero app can now act inside your customers' accounts, for example replying when an owner texts photos. You can close this tab.");
  } catch (err) {
    console.error("GHL OAuth callback:", err);
    return page("Connection failed", "GoHighLevel didn't accept the install. Try the install link again, or check the app's client ID and secret.", 502);
  }
}
