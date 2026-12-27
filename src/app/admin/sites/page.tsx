import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, listSites } from "@/lib/admin";
import { AdminShell } from "../_components/AdminShell";
import { btn, day, field, PLAN_LABEL, Pill, STATUS_TONE, TEXTING_LABEL, TEXTING_TONE } from "../_components/ui";

export default function SitesPage(props: PageProps<"/admin/sites">) {
  return (
    <Suspense>
      <Sites {...props} />
    </Suspense>
  );
}

const FILTERS = [
  { value: "", label: "All" },
  { value: "active", label: "Live" },
  { value: "preview", label: "Previews" },
  { value: "cancelled", label: "Cancelled" },
];

async function Sites({ searchParams }: PageProps<"/admin/sites">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const sites = await listSites({ q, status });
  const live = sites.filter((s) => s.status === "active").length;

  return (
    <AdminShell admin={admin} active="sites">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Sites</h1>
        <p className="text-muted">
          {sites.length} {sites.length === 1 ? "site" : "sites"}
          {!status && ` · ${live} live`}
          {sites.length === 500 && " (showing the newest 500)"}
        </p>
      </div>

      <form className="flex flex-col gap-3 sm:flex-row" role="search">
        <input name="q" defaultValue={q} placeholder="Business, city, email, domain or slug" aria-label="Search sites" className={field} />
        <select name="status" defaultValue={status} aria-label="Status" className={`${field} sm:w-44`}>
          {FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <button className={`${btn.primary} min-h-11 px-6`}>Search</button>
      </form>

      {sites.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-6 text-muted">No sites match. Try a shorter search.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {sites.map((s) => (
            <li key={s.id}>
              <Link href={`/admin/sites/${s.slug}`} className="flex flex-col gap-1.5 px-5 py-4 hover:bg-surface md:flex-row md:items-center md:gap-6">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.name}</p>
                  <p className="truncate text-sm text-muted">
                    {[s.city, s.industry, s.customDomain ?? s.slug].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={STATUS_TONE[s.status] ?? "plain"}>{s.removed ? "Removed" : s.status === "active" ? "Live" : s.status}</Pill>
                  {s.plan && <Pill tone="plain">{PLAN_LABEL[s.plan] ?? s.plan}</Pill>}
                  {s.texting && <Pill tone={TEXTING_TONE[s.texting]}>Texting: {TEXTING_LABEL[s.texting]}</Pill>}
                  <span className="text-sm text-muted md:w-28 md:text-right">{day(s.createdAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
