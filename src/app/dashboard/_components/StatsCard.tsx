import type { SiteStats } from "@/lib/site-stats";
import { Card } from "./Shell";

const SOURCE_LABEL: Record<string, string> = {
  search: "Google and other search",
  ai: "AI assistants (ChatGPT, Gemini…)",
  social: "Facebook and social",
  directories: "Yelp, Angi and directories",
  direct: "Typed in or from a text or email",
  other: "Other websites",
};

function Change({ now, before }: { now: number; before: number }) {
  if (!before && !now) return null;
  if (!before) return <span className="text-sm font-semibold text-success">New</span>;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <span className="text-sm font-semibold text-muted">Same as before</span>;
  return <span className={`text-sm font-semibold ${pct > 0 ? "text-success" : "text-muted"}`}>{pct > 0 ? "▲" : "▼"} {Math.abs(pct)}% vs. the 30 days before</span>;
}

/** "Your website this month": visits, calls, requests and where visitors came from. */
export function StatsCard({ stats }: { stats: SiteStats }) {
  const max = Math.max(1, ...stats.daily.map((d) => d.visits));
  const tiles = [
    { label: "Visitors", value: stats.visits, before: stats.visitsBefore },
    { label: "Call button taps", value: stats.calls, before: stats.callsBefore },
    { label: "Requests sent", value: stats.requests, before: stats.requestsBefore },
  ];
  const extras = [
    stats.texts && `${stats.texts} text${stats.texts === 1 ? "" : "s"}`,
    stats.directions && `${stats.directions} directions`,
    stats.bookings && `${stats.bookings} booking${stats.bookings === 1 ? "" : "s"} started`,
    stats.quoteClicks && `${stats.quoteClicks} quote button${stats.quoteClicks === 1 ? "" : "s"} tapped`,
  ].filter(Boolean);
  const totalSources = stats.sources.reduce((s, x) => s + x.visits, 0);

  return (
    <Card>
      <h2 className="text-xl font-extrabold">Your website, last 30 days</h2>
      {stats.visits === 0 && stats.requests === 0 ? (
        <p className="mt-2 text-muted">No visits counted yet. Counting started when your site went live on SiteZero; numbers show up here as people find you.</p>
      ) : (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {tiles.map((t) => (
              <div key={t.label} className="rounded-2xl bg-surface p-4">
                <p className="text-sm font-semibold text-muted">{t.label}</p>
                <p className="mt-1 text-4xl font-extrabold tracking-tight">{t.value.toLocaleString("en-US")}</p>
                <Change now={t.value} before={t.before} />
              </div>
            ))}
          </div>
          {extras.length > 0 && <p className="mt-3 text-sm text-muted">Also: {extras.join(" · ")}.</p>}
          <div className="mt-6" aria-hidden="true">
            <div className="flex h-20 items-end gap-[3px]">
              {stats.daily.map((d) => (
                <span key={d.day} className="flex-1 rounded-t bg-electric/80" style={{ height: `${Math.max(3, (d.visits / max) * 100)}%`, opacity: d.visits ? 1 : 0.25 }} title={`${d.day}: ${d.visits}`} />
              ))}
            </div>
            <p className="mt-1 flex justify-between text-xs text-muted"><span>30 days ago</span><span>Today</span></p>
          </div>
          {totalSources > 0 && (
            <div className="mt-6">
              <p className="text-sm font-bold">Where visitors came from</p>
              <ul className="mt-2 grid gap-2">
                {stats.sources.map((s) => (
                  <li key={s.source} className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm">
                    <span>
                      {SOURCE_LABEL[s.source] ?? s.source}
                      <span className="mt-1 block h-1.5 rounded-full bg-electric/80" style={{ width: `${Math.max(4, (s.visits / totalSources) * 100)}%` }} />
                    </span>
                    <span className="font-semibold">{Math.round((s.visits / totalSources) * 100)}%</span>
                  </li>
                ))}
              </ul>
              {stats.phoneShare !== null && <p className="mt-3 text-sm text-muted">{stats.phoneShare}% of visitors were on a phone.</p>}
            </div>
          )}
        </>
      )}
    </Card>
  );
}
