import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, listLeads } from "@/lib/admin";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { Filters, str } from "../_components/Filters";
import { day, Pill } from "../_components/ui";

export default function LeadsPage(props: PageProps<"/admin/leads">) {
  return (
    <Suspense>
      <Leads {...props} />
    </Suspense>
  );
}

const scoreTone = (s: number) => (s >= 75 ? "live" : s >= 50 ? "warn" : "danger") as "live" | "warn" | "danger";

async function Leads({ searchParams }: PageProps<"/admin/leads">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const sp = await searchParams;
  const q = str(sp.q);
  const mode = str(sp.mode);
  const email = str(sp.email);
  const leads = await listLeads({ q, mode, email });
  const withEmail = leads.filter((l) => l.ownerEmail).length;

  return (
    <AdminShell admin={admin} active="leads">
      <PageTitle title="Leads" intro={`${leads.length} businesses found by the outreach engine · ${withEmail} with an owner email${leads.length === 500 ? " · newest 500" : ""}`} />
      <Filters
        q={q}
        placeholder="Business, email, address, website or trade"
        selects={[
          { name: "mode", label: "Type", value: mode, options: [{ value: "", label: "All types" }, { value: "website", label: "Has a weak website" }, { value: "no_website", label: "No website" }] },
          { name: "email", label: "Email", value: email, options: [{ value: "", label: "Any email" }, { value: "yes", label: "Has owner email" }, { value: "no", label: "No email found" }] },
        ]}
      />
      {leads.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-6 text-muted">No leads match.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {leads.map((l) => (
            <li key={l.id} className="flex flex-col gap-2 px-5 py-4 md:flex-row md:items-center md:gap-6">
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {l.siteSlug ? (
                    <Link href={`/admin/sites/${l.siteSlug}`} className="hover:underline">
                      {l.name}
                    </Link>
                  ) : (
                    l.name
                  )}
                </p>
                <p className="truncate text-sm text-muted">{[l.category, l.address].filter(Boolean).join(" · ")}</p>
                <p className="truncate text-sm">
                  {l.ownerEmail ? (
                    <>
                      {l.ownerName ? `${l.ownerName} · ` : ""}
                      <a className="text-electric-deep underline" href={`mailto:${l.ownerEmail}`}>
                        {l.ownerEmail}
                      </a>
                      {l.emailSource && <span className="text-muted"> ({l.emailSource})</span>}
                    </>
                  ) : (
                    <span className="text-muted">No owner email</span>
                  )}
                </p>
                {l.error && <p className="truncate text-sm text-danger">{l.error}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {l.auditScore !== null && <Pill tone={scoreTone(l.auditScore)}>Google/AI {l.auditScore}</Pill>}
                {l.designScore !== null && <Pill tone={scoreTone(l.designScore)}>Design {l.designScore}</Pill>}
                <Pill tone="plain">{l.mode === "website" ? "Weak website" : l.mode === "no_website" ? "No website" : (l.mode ?? "—")}</Pill>
                {l.queued && <Pill tone="info">Queued</Pill>}
                {l.website && (
                  <a href={l.website} target="_blank" rel="noreferrer" className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
                    Their site
                  </a>
                )}
                {l.previewUrl && (
                  <a href={l.previewUrl} target="_blank" rel="noreferrer" className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
                    Preview
                  </a>
                )}
                <span className="text-sm text-muted md:w-24 md:text-right">{day(l.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
