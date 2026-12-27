import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, listOutreach } from "@/lib/admin";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { Filters, str } from "../_components/Filters";
import { Panel, Pill, when } from "../_components/ui";

export default function OutreachPage(props: PageProps<"/admin/outreach">) {
  return (
    <Suspense>
      <Outreach {...props} />
    </Suspense>
  );
}

async function Outreach({ searchParams }: PageProps<"/admin/outreach">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const sp = await searchParams;
  const q = str(sp.q);
  const status = str(sp.status);
  const rows = await listOutreach({ q, status });
  const by = (c: string) => rows.filter((r) => r.campaign === c).length;
  const stopped = rows.filter((r) => r.stoppedAt).length;
  const errors = rows.filter((r) => r.error).length;

  return (
    <AdminShell admin={admin} active="outreach">
      <PageTitle title="Outreach" intro="Preview emails queued in Instantly. Replies, opens and bounces live in Instantly for now." >
        <a href="https://app.instantly.ai/app/campaigns" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-xl border-2 border-line bg-white px-4 text-sm font-bold hover:border-navy">
          Open Instantly
        </a>
      </PageTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Previews campaign", by("Previews")],
          ["Rebuilds campaign", by("Rebuilds")],
          ["Stopped", stopped],
          ["Errors", errors],
        ].map(([label, n]) => (
          <div key={label} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-sm font-semibold text-muted">{label}</p>
            <p className="mt-1 text-2xl font-extrabold">{n}</p>
          </div>
        ))}
      </div>
      <Filters
        q={q}
        placeholder="Email or site"
        selects={[{ name: "status", label: "Status", value: status, options: [{ value: "", label: "Any status" }, { value: "queued", label: "Queued" }, { value: "stopped", label: "Stopped" }, { value: "failed", label: "Failed" }] }]}
      />
      {rows.length === 0 ? (
        <Panel>
          <p className="text-muted">Nothing sent yet. The weekly engine run adds leads here once the campaigns launch.</p>
        </Panel>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-1.5 px-5 py-4 md:flex-row md:items-center md:gap-6">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{r.firstName ? `${r.firstName} · ` : ""}{r.email}</p>
                <Link href={`/admin/sites/${r.siteSlug}`} className="text-sm text-electric-deep hover:underline">
                  {r.siteSlug}
                </Link>
                {r.error && <p className="truncate text-sm text-danger">{r.error}</p>}
                {r.stopReason && <p className="text-sm text-muted">Stopped: {r.stopReason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="plain">{r.campaign}</Pill>
                <Pill tone={r.status === "failed" ? "danger" : r.stoppedAt ? "plain" : "info"}>{r.status}</Pill>
                <span className="text-sm text-muted md:w-32 md:text-right">{when(r.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
