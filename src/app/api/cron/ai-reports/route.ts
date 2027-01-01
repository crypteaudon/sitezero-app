import { connection, NextResponse } from "next/server";
import { dueReports, enginesReady, runReport } from "@/lib/ai-report";

/**
 * Vercel Cron (daily, see vercel.json): runs AI visibility reports that are due. Site + AI sites get
 * one a month, other live plans a one-time teaser. A few sites per run keeps each run short.
 * Refuses anything without CRON_SECRET when set. Does nothing until an assistant key is set.
 */
export const maxDuration = 300;

export async function GET(req: Request) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    console.warn("cron ai-reports: refused, missing or wrong CRON_SECRET");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!enginesReady().length) {
    console.info("cron ai-reports: ran 0 (no assistant keys set)");
    return NextResponse.json({ ran: 0, reason: "no assistant keys set" });
  }
  const due = await dueReports(3);
  const results = await Promise.all(
    due.map((d) =>
      runReport(d.siteId, d.kind, { notify: true, by: "SiteZero (monthly report)" })
        .then((r) => ({ site: d.siteId, kind: d.kind, status: r.status }))
        .catch((e) => ({ site: d.siteId, kind: d.kind, status: `error: ${e instanceof Error ? e.message : e}` })),
    ),
  );
  // One line per run so the daily health check can see the job ran and what it did.
  const failed = results.filter((r) => r.status !== "done").map((r) => `${r.site} ${r.kind}: ${r.status}`);
  console.info(`cron ai-reports: ran ${results.length}${failed.length ? `, not done: ${failed.join("; ")}` : ""}`);
  return NextResponse.json({ ran: results.length, results });
}
