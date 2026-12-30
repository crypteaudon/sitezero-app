import { NextResponse, type NextRequest } from "next/server";
import { readReportOff } from "@/lib/report-email";
import { getSiteForDashboard, updateSite } from "@/lib/sites";

/** One-click "turn these emails off" from the monthly results email. */
export async function GET(req: NextRequest) {
  const siteId = readReportOff(req.nextUrl.searchParams.get("t") ?? undefined);
  const site = siteId ? await getSiteForDashboard(siteId) : null;
  if (site) await updateSite(site.id, { content: { reportEmail: { ...(site.content.reportEmail ?? {}), off: true } } });
  const msg = site ? "Done. You won't get the monthly results email anymore. Your numbers are always on your dashboard." : "That link didn't work. Sign in to your dashboard to change your emails.";
  return new NextResponse(`<!doctype html><meta name="viewport" content="width=device-width"><title>SiteZero</title><body style="font-family:system-ui,sans-serif;max-width:520px;margin:15vh auto;padding:0 20px;color:#0B1B3F"><h1 style="font-size:24px">${site ? "Emails turned off" : "Link expired"}</h1><p>${msg}</p><p><a href="/dashboard" style="color:#2563FF">Open your dashboard</a></p></body>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
