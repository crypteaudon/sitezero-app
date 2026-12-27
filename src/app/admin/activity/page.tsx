import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, loadActivity } from "@/lib/admin";
import { AdminShell } from "../_components/AdminShell";
import { Pill, when } from "../_components/ui";

export default function ActivityPage(props: PageProps<"/admin/activity">) {
  return (
    <Suspense>
      <Activity {...props} />
    </Suspense>
  );
}

async function Activity({ searchParams }: PageProps<"/admin/activity">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const sp = await searchParams;
  const all = sp.show === "all";
  const rows = await loadActivity({ team: !all });

  return (
    <AdminShell admin={admin} active="activity">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Activity</h1>
          <p className="text-muted">{all ? "Everything: team actions and system notices." : "Every action taken in admin, newest first."}</p>
        </div>
        <div className="flex gap-1 rounded-xl border border-line bg-white p-1 text-sm font-bold">
          <Link href="/admin/activity" className={`rounded-lg px-3 py-1.5 ${!all ? "bg-navy text-white" : "text-muted"}`}>
            Team
          </Link>
          <Link href="/admin/activity?show=all" className={`rounded-lg px-3 py-1.5 ${all ? "bg-navy text-white" : "text-muted"}`}>
            Everything
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-6 text-muted">Nothing yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 px-5 py-3.5 md:flex-row md:items-center md:gap-5">
              <span className="text-sm text-muted md:w-36 md:shrink-0">{when(r.createdAt)}</span>
              <p className="min-w-0 flex-1 break-words">{r.summary}</p>
              <div className="flex flex-wrap items-center gap-2">
                {r.siteSlug && (
                  <Link href={`/admin/sites/${r.siteSlug}`} className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
                    {r.siteSlug}
                  </Link>
                )}
                <Pill tone={r.actor === "system" ? "plain" : "info"}>{r.actor === "system" ? "System" : r.actor}</Pill>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
