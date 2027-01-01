import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, listLeads, type LeadSort } from "@/lib/admin";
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
  const sort = (str(sp.sort) || "newest") as LeadSort;
  const dir = str(sp.dir);
  const page = Math.max(1, Number(str(sp.page)) || 1);
  const PER = 200;
  const { rows: leads, total, withEmail } = await listLeads({ q, mode, email, sort, dir, page, perPage: PER });
  const pages = Math.max(1, Math.ceil(total / PER));
  // Scores sort worst-first by default (best prospects on top); names A–Z; newest first.
  const defaultDir = (s: LeadSort) => (s === "newest" ? "desc" : "asc");
  const curDir = dir || defaultDir(sort);
  const href = (p: Record<string, string>) => {
    const u = new URLSearchParams({ ...(q && { q }), ...(mode && { mode }), ...(email && { email }), sort, dir: curDir, ...p });
    if (u.get("sort") === "newest" && u.get("dir") === "desc") { u.delete("sort"); u.delete("dir"); }
    if (u.get("page") === "1") u.delete("page");
    const qs = u.toString();
    return (qs ? `/admin/leads?${qs}` : "/admin/leads") as "/admin/leads";
  };
  const SORTS: { value: LeadSort; label: string }[] = [
    { value: "newest", label: "Newest" },
    { value: "audit", label: "Google/AI score" },
    { value: "design", label: "Design score" },
    { value: "city", label: "City" },
    { value: "state", label: "State" },
    { value: "trade", label: "Trade" },
  ];
  const arrow = (s: LeadSort) => (sort !== s ? "" : curDir === "asc" ? (s === "audit" || s === "design" ? " ↑ low first" : s === "newest" ? " ↑ oldest" : " A–Z") : s === "audit" || s === "design" ? " ↓ high first" : s === "newest" ? "" : " Z–A");

  return (
    <AdminShell admin={admin} active="leads">
      <PageTitle title="Leads" intro={`${total} businesses found by the outreach engine · ${withEmail} with an owner email`} />
      <Filters
        q={q}
        placeholder="Business, email, address, website or trade"
        selects={[
          { name: "mode", label: "Type", value: mode, options: [{ value: "", label: "All types" }, { value: "website", label: "Has a weak website" }, { value: "no_website", label: "No website" }] },
          { name: "email", label: "Email", value: email, options: [{ value: "", label: "Any email" }, { value: "yes", label: "Has owner email" }, { value: "no", label: "No email found" }] },
        ]}
        hidden={{ sort, dir: curDir }}
      />
      <nav aria-label="Sort leads" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-bold text-muted">Sort by</span>
        {SORTS.map((o) => (
          <Link
            key={o.value}
            href={href({ sort: o.value, dir: sort === o.value ? (curDir === "asc" ? "desc" : "asc") : defaultDir(o.value), page: "1" })}
            aria-current={sort === o.value ? "true" : undefined}
            className={`rounded-full border px-3 py-1.5 font-bold ${sort === o.value ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy"}`}
          >
            {o.label}
            {arrow(o.value)}
          </Link>
        ))}
        <span className="text-muted">Tap again to reverse. Leads with no value go last.</span>
      </nav>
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
                <p className="truncate text-sm text-muted">{[l.trade, l.city && l.state ? `${l.city}, ${l.state}` : "No address (service area)", l.trade !== l.category ? l.category : null].filter(Boolean).join(" · ")}</p>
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
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm font-bold">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className="rounded-xl border border-line bg-white px-4 py-2 hover:border-navy">Previous</Link> : <span />}
          <span className="text-muted">Page {page} of {pages} · {(page - 1) * PER + 1}–{Math.min(page * PER, total)} of {total}</span>
          {page < pages ? <Link href={href({ page: String(page + 1) })} className="rounded-xl border border-line bg-white px-4 py-2 hover:border-navy">Next</Link> : <span />}
        </nav>
      )}
    </AdminShell>
  );
}
