import { connection, NextResponse } from "next/server";
import { checkAndNotify } from "@/lib/domain-notify";
import { finishDomainPurchase } from "@/lib/domain-purchase";
import { sitesAwaitingDomain, sitesWithPendingDomainPurchase } from "@/lib/sites";

/**
 * Vercel Cron (every 15 minutes, see vercel.json): checks live sites whose own domain isn't
 * connected yet and emails each owner once when it is, and finishes paid domain purchases. With CRON_SECRET set, Vercel sends it as
 * a Bearer token and anything else is refused; the job is harmless (each owner is emailed once).
 */
export const maxDuration = 60;

export async function GET(req: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    console.warn("cron domains: refused, missing or wrong CRON_SECRET");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const sites = await sitesAwaitingDomain().catch(() => []);
  let connected = 0;
  for (const site of sites) {
    if ((await checkAndNotify(site).catch(() => "unknown")) === "connected") connected++;
  }
  // Domain purchases whose owner paid but didn't come back to the dashboard.
  let registered = 0;
  for (const site of await sitesWithPendingDomainPurchase().catch(() => [])) {
    if ((await finishDomainPurchase(site).catch(() => "pending")) === "registered") registered++;
  }
  // One line per run so the daily health check can see the job ran and what it did.
  console.info(`cron domains: checked ${sites.length}, connected ${connected}, registered ${registered}`);
  return NextResponse.json({ checked: sites.length, connected, registered });
}
