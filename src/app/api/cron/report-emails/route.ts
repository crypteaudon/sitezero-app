import { connection, NextResponse } from "next/server";
import { runReportEmails } from "@/lib/report-email";

/**
 * Vercel Cron (1st to 3rd of each month, see vercel.json): the free monthly results email to every
 * live customer. Each site gets one per month however often this runs.
 */
export const maxDuration = 300;

export async function GET(req: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    console.warn("cron report-emails: refused, missing or wrong CRON_SECRET");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const month = new Date().toISOString().slice(0, 7);
  const result = await runReportEmails(month);
  console.info(`cron report-emails: ${month} ${JSON.stringify(result)}`);
  return NextResponse.json({ month, ...result });
}
