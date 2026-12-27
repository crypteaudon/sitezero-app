import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, loadActivity, loadOverview, loadQueue, TASK_LABEL } from "@/lib/admin";
import { AdminShell, PageTitle } from "./_components/AdminShell";
import { ago, Panel, PLAN_LABEL, Pill, when } from "./_components/ui";

export default function OverviewPage() {
  return (
    <Suspense>
      <Overview />
    </Suspense>
  );
}

const URGENT = new Set(["domain_failed", "domain_mismatch", "link_account"]);

async function Overview() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const [o, queue, activity] = await Promise.all([loadOverview(), loadQueue(), loadActivity({ team: false })]);
  const top = [...queue.open].sort((a, b) => Number(URGENT.has(b.kind)) - Number(URGENT.has(a.kind))).slice(0, 5);

  const stats: { label: string; value: string; note?: string; href: "/admin/sites" | "/admin/todo" | "/admin/claims" | "/admin/outreach" | "/admin/leads" }[] = [
    { label: "Live sites", value: String(o.live), note: `${o.previews} previews`, href: "/admin/sites" },
    { label: "Est. monthly revenue", value: `$${o.mrr.toLocaleString()}`, note: "Live sites at monthly list price", href: "/admin/sites" },
    { label: "Open to-dos", value: String(o.openTodos), note: o.urgentTodos ? `${o.urgentTodos} urgent` : "None urgent", href: "/admin/todo" },
    { label: "Checkouts, 7 days", value: String(o.claims7d), note: `${o.paid30d} paid in 30 days`, href: "/admin/claims" },
    { label: "Outreach, 7 days", value: String(o.outreach7d), note: "Leads sent to Instantly", href: "/admin/outreach" },
    { label: "New leads, 7 days", value: String(o.leads7d), note: "Found by the engine", href: "/admin/leads" },
  ];

  return (
    <AdminShell admin={admin} active="overview">
      <PageTitle title="Overview" intro={`Signed in as ${admin}.`} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl border border-line bg-white p-4 hover:border-navy md:p-5">
            <p className="text-sm font-semibold text-muted">{s.label}</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight">{s.value}</p>
            {s.note && <p className={`mt-1 text-sm ${s.label === "Open to-dos" && o.urgentTodos ? "font-semibold text-danger" : "text-muted"}`}>{s.note}</p>}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Needs attention"
          action={
            <Link href="/admin/todo" className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
              All to-dos
            </Link>
          }
        >
          {top.length === 0 ? (
            <p className="text-muted">Nothing waiting.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {top.map((t) => (
                <li key={t.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <Pill tone={URGENT.has(t.kind) ? "danger" : t.kind === "message" ? "plain" : "info"}>{TASK_LABEL[t.kind] ?? t.kind}</Pill>
                    <span className="text-sm text-muted">{ago(t.createdAt)}</span>
                  </div>
                  {t.siteSlug ? (
                    <Link href={`/admin/sites/${t.siteSlug}`} className="mt-1 block font-semibold hover:underline">
                      {t.title}
                    </Link>
                  ) : (
                    <p className="mt-1 font-semibold">{t.title}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Live sites by plan">
          {o.live === 0 ? (
            <p className="text-muted">No live sites yet. They show here once owners pay.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {Object.entries(PLAN_LABEL).map(([id, label]) => {
                const n = o.byPlan[id] ?? 0;
                return (
                  <li key={id}>
                    <div className="flex justify-between text-[15px]">
                      <span className="font-semibold">{label}</span>
                      <span className="text-muted">{n}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-sky">
                      <div className="h-2 rounded-full bg-electric" style={{ width: `${o.live ? (n / o.live) * 100 : 0}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title="Recent activity"
        action={
          <Link href="/admin/activity?show=all" className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
            All activity
          </Link>
        }
      >
        {activity.length === 0 ? (
          <p className="text-muted">Nothing yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {activity.slice(0, 8).map((a) => (
              <li key={a.id} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
                <span className="text-sm text-muted sm:w-32 sm:shrink-0">{when(a.createdAt)}</span>
                <span className="min-w-0 flex-1 break-words">{a.summary}</span>
                <span className="text-sm text-muted">{a.actor === "system" ? "System" : a.actor}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </AdminShell>
  );
}
