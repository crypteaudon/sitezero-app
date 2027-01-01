import { connection, NextResponse } from "next/server";
import { syncSiteBilling } from "@/lib/billing";
import { claimedSites } from "@/lib/sites";
import { syncAddons } from "@/lib/addons";

/**
 * Vercel Cron (daily, see vercel.json): keeps each claimed site's plan and live/ended state in
 * step with Stripe, so a plan change or cancellation made in the billing portal reaches the site
 * even if the owner never reopens Plan & billing. Refuses anything without CRON_SECRET when set.
 */
export const maxDuration = 120;

export async function GET(req: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    console.warn("cron billing: refused, missing or wrong CRON_SECRET");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const sites = await claimedSites().catch(() => []);
  let failed = 0;
  for (const site of sites) {
    await syncSiteBilling(site).catch((err) => (failed++, console.error(`billing sync ${site.slug}:`, err)));
    await syncAddons(site).catch((err) => console.error(`add-on sync ${site.slug}:`, err));
  }
  // One line per run so the daily health check can see the job ran and what it did.
  console.info(`cron billing: checked ${sites.length}, failed ${failed}`);
  return NextResponse.json({ checked: sites.length, failed });
}
