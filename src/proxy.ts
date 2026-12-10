import { NextResponse, type NextRequest } from "next/server";

/**
 * Routes each request by host name:
 *  - the app domain (or localhost / *.vercel.app)  -> the SiteZero app as-is
 *  - <slug>.<NEXT_PUBLIC_PREVIEW_DOMAIN>           -> /s/<slug>
 *  - any other host (a customer's own domain)      -> /s/@<host>
 * Customer sites are a single page for now, so every path on those hosts maps to it.
 */
const APP_DOMAIN = process.env.NEXT_PUBLIC_APP_DOMAIN ?? "";
const PREVIEW_DOMAIN = process.env.NEXT_PUBLIC_PREVIEW_DOMAIN ?? "";

function isAppHost(host: string): boolean {
  // With no domains configured (local dev, first Vercel deploy) everything is the app.
  if (!APP_DOMAIN && !PREVIEW_DOMAIN) return true;
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app") ||
    host === APP_DOMAIN ||
    host === `www.${APP_DOMAIN}` ||
    host === PREVIEW_DOMAIN
  );
}

export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const { search } = request.nextUrl;

  // Local testing of previews: http://<slug>.localhost:3000
  if (host.endsWith(".localhost")) {
    const slug = host.slice(0, -".localhost".length);
    return NextResponse.rewrite(new URL(`/s/${slug}${search}`, request.url));
  }

  if (isAppHost(host)) return NextResponse.next();

  if (PREVIEW_DOMAIN && host.endsWith(`.${PREVIEW_DOMAIN}`)) {
    const slug = host.slice(0, -(PREVIEW_DOMAIN.length + 1));
    return NextResponse.rewrite(new URL(`/s/${slug}${search}`, request.url));
  }

  // A customer's own domain.
  const domain = host.replace(/^www\./, "");
  return NextResponse.rewrite(new URL(`/s/${encodeURIComponent(`@${domain}`)}${search}`, request.url));
}

export const config = {
  // Skip Next internals, the API (photos are shared by every host) and static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt)$).*)"],
};
