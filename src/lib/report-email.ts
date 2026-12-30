import "server-only";
import { button, esc, h1, layout, p, sendEmail } from "./email";
import { getOwnerEmail, getSiteForDashboard, db, updateSite } from "./sites";
import { siteStats } from "./site-stats";
import { signToken, verifyToken } from "./session";
import { APP_ORIGIN } from "./urls";
import type { Site } from "./types";

/**
 * Monthly results email (free, every live plan): last 30 days of visits, call taps and requests,
 * sent on the 1st. One per site per month; owners can turn it off with one click.
 */
const SOURCE: Record<string, string> = { search: "Google and other search", ai: "AI assistants like ChatGPT", social: "Facebook and social", directories: "Yelp, Angi and directories", direct: "typed in, or from a text or email", other: "other websites" };

export function reportOffUrl(siteId: string): string {
  return `${APP_ORIGIN}/api/report-email/off?t=${encodeURIComponent(signToken({ p: "report-off", siteId, exp: Math.floor(Date.now() / 1000) + 400 * 86400 }))}`;
}
export function readReportOff(t: string | undefined): string | null {
  return verifyToken<{ p: string; exp: number; siteId: string }>(t, "report-off")?.siteId ?? null;
}

function change(now: number, before: number): string {
  if (!before) return "";
  const pct = Math.round(((now - before) / before) * 100);
  return pct === 0 ? " (same as the month before)" : ` (${pct > 0 ? "up" : "down"} ${Math.abs(pct)}%)`;
}

export async function sendReportEmail(site: Site, month: string): Promise<"sent" | "skipped"> {
  if (site.status !== "active" || site.content.reportEmail?.off || site.content.reportEmail?.lastSent === month) return "skipped";
  const email = await getOwnerEmail(site.id);
  const stats = await siteStats(site.id, 30);
  if (!email || !stats) return "skipped";
  const top = stats.sources[0];
  const lines = [
    `<strong>${stats.visits.toLocaleString("en-US")}</strong> people visited your site${change(stats.visits, stats.visitsBefore)}.`,
    `<strong>${stats.calls}</strong> tapped your call button${change(stats.calls, stats.callsBefore)}.`,
    `<strong>${stats.requests}</strong> sent you a request from your site${change(stats.requests, stats.requestsBefore)}.`,
    ...(top && stats.visits ? [`Most visitors came from ${esc(SOURCE[top.source] ?? top.source)}.`] : []),
  ];
  const quiet = stats.visits === 0 && stats.requests === 0;
  const body =
    h1(`${site.business.name}: your website last month`) +
    (quiet ? p("No visits were counted in the last 30 days yet. Share your site link on Facebook and in your Google Business Profile to get people looking.") : lines.map((l) => p(l)).join("")) +
    button("See the details", `${APP_ORIGIN}/dashboard`) +
    p(`<span style="font-size:13px;color:#64748B;">You get this once a month with your SiteZero plan. <a href="${reportOffUrl(site.id)}" style="color:#64748B;">Turn these emails off</a>.</span>`);
  await sendEmail({
    to: email,
    tags: ["sitezero-customer"],
    subject: quiet ? `Your website last month: ${site.business.name}` : `${stats.visits} visitors, ${stats.calls} calls, ${stats.requests} requests last month`,
    html: layout({ preheader: `How ${site.business.name}'s website did in the last 30 days.`, body }),
    text: `${site.business.name}: your website last month\n\n${lines.map((l) => l.replace(/<[^>]+>/g, "")).join("\n")}\n\nDetails: ${APP_ORIGIN}/dashboard\nTurn off: ${reportOffUrl(site.id)}`,
  });
  await updateSite(site.id, { content: { reportEmail: { ...(site.content.reportEmail ?? {}), lastSent: month } } });
  return "sent";
}

/** Live sites that haven't had this month's email. */
export async function dueReportSites(month: string, limit = 40): Promise<string[]> {
  const { data } = await db().from("sites").select("id,content").eq("status", "active").neq("source", "demo").limit(2000);
  return (data ?? [])
    .filter((r) => {
      const re = (r.content as Site["content"] | null)?.reportEmail;
      return !re?.off && re?.lastSent !== month;
    })
    .slice(0, limit)
    .map((r) => r.id as string);
}

export async function runReportEmails(month: string): Promise<{ sent: number; skipped: number }> {
  let sent = 0, skipped = 0;
  for (const id of await dueReportSites(month)) {
    const site = await getSiteForDashboard(id);
    if (!site) continue;
    const r = await sendReportEmail(site, month).catch((err) => {
      console.error("report email:", err);
      return "skipped" as const;
    });
    if (r === "sent") sent++; else skipped++;
  }
  return { sent, skipped };
}
