import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, listClaims } from "@/lib/admin";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { Filters, str, Tabs } from "../_components/Filters";
import { PLAN_LABEL, Pill, when } from "../_components/ui";

export default function ClaimsPage(props: PageProps<"/admin/claims">) {
  return (
    <Suspense>
      <Claims {...props} />
    </Suspense>
  );
}

async function Claims({ searchParams }: PageProps<"/admin/claims">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const sp = await searchParams;
  const q = str(sp.q);
  const state = str(sp.state);
  const rows = await listClaims({ q, state });

  return (
    <AdminShell admin={admin} active="claims">
      <PageTitle title="Checkouts" intro="Every plan choice on a claim page. Paid ones went live; open ones started checkout but haven't paid (yet)." />
      <Tabs
        base="/admin/claims"
        param="state"
        value={state}
        tabs={[
          { value: "", label: "All" },
          { value: "open", label: "Not paid" },
          { value: "paid", label: "Paid" },
        ]}
      />
      <Filters q={q} placeholder="Email or site" />
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-6 text-muted">No checkouts match.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-1.5 px-5 py-4 md:flex-row md:items-center md:gap-6">
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{r.email}</p>
                <Link href={`/admin/sites/${r.siteSlug}`} className="text-sm text-electric-deep hover:underline">
                  {r.siteSlug}
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="plain">
                  {PLAN_LABEL[r.plan] ?? r.plan} · {r.period}
                </Pill>
                {r.doneForYou && <Pill tone="info">Done-for-you</Pill>}
                {r.outbound && <Pill tone="plain">From outreach</Pill>}
                {r.discountCode && (
                  <Pill tone="info">
                    Code {r.discountCode}
                    {r.discountAmount ? ` · −$${r.discountAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}` : ""}
                  </Pill>
                )}
                {r.amountTotal != null && <Pill tone="plain">${r.amountTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })} charged</Pill>}
                {r.fulfilledAt ? <Pill tone="live">Paid {when(r.fulfilledAt)}</Pill> : <Pill tone="warn">Not paid</Pill>}
                <span className="text-sm text-muted md:w-32 md:text-right">{when(r.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
