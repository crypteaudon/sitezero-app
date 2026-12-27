import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, globalSearch, TASK_LABEL } from "@/lib/admin";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { str } from "../_components/Filters";
import { day, Panel, PLAN_LABEL, Pill, STATUS_TONE } from "../_components/ui";

export default function SearchPage(props: PageProps<"/admin/search">) {
  return (
    <Suspense>
      <Search {...props} />
    </Suspense>
  );
}

function Group({ title, count, href, children }: { title: string; count: number; href?: string; children: ReactNode }) {
  if (!count) return null;
  return (
    <Panel
      title={`${title} (${count}${count === 20 ? "+" : ""})`}
      action={
        href && (
          <Link href={href as "/admin"} className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
            See all
          </Link>
        )
      }
    >
      <ul className="flex flex-col divide-y divide-line">{children}</ul>
    </Panel>
  );
}

const row = "flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0";

async function Search({ searchParams }: PageProps<"/admin/search">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const q = str((await searchParams).q).trim();
  const r = await globalSearch(q);
  const total = r.sites.length + r.leads.length + r.claims.length + r.outreach.length + r.todos.length;
  const enc = encodeURIComponent(q);

  return (
    <AdminShell admin={admin} active="search" query={q}>
      <PageTitle
        title={q ? `Results for “${q}”` : "Search"}
        intro={q.length < 2 ? "Type at least 2 letters: a business, city, email, domain, slug or anything in a to-do." : total ? `${total} matches across sites, leads, checkouts, outreach and to-dos.` : "No matches. Try part of a name or email."}
      />

      <Group title="Sites" count={r.sites.length} href={`/admin/sites?q=${enc}`}>
        {r.sites.map((s) => (
          <li key={s.id} className={row}>
            <Link href={`/admin/sites/${s.slug}`} className="min-w-0">
              <p className="truncate font-bold hover:underline">{s.name}</p>
              <p className="truncate text-sm text-muted">{[s.city, s.ownerEmail, s.customDomain ?? s.slug].filter(Boolean).join(" · ")}</p>
            </Link>
            <div className="flex gap-2">
              <Pill tone={STATUS_TONE[s.status] ?? "plain"}>{s.status === "active" ? "Live" : s.status}</Pill>
              {s.plan && <Pill tone="plain">{PLAN_LABEL[s.plan] ?? s.plan}</Pill>}
            </div>
          </li>
        ))}
      </Group>

      <Group title="To-dos and messages" count={r.todos.length}>
        {r.todos.map((t) => (
          <li key={t.id} className={row}>
            <div className="min-w-0">
              {t.siteSlug ? (
                <Link href={`/admin/sites/${t.siteSlug}`} className="font-bold hover:underline">
                  {t.title}
                </Link>
              ) : (
                <p className="font-bold">{t.title}</p>
              )}
              <p className="truncate text-sm text-muted">{t.detail.split("\n")[0]}</p>
            </div>
            <div className="flex gap-2">
              <Pill tone="info">{TASK_LABEL[t.kind] ?? t.kind}</Pill>
              <Pill tone={t.doneAt ? "plain" : "warn"}>{t.doneAt ? "Done" : "Open"}</Pill>
            </div>
          </li>
        ))}
      </Group>

      <Group title="Leads" count={r.leads.length} href={`/admin/leads?q=${enc}`}>
        {r.leads.map((l) => (
          <li key={l.id} className={row}>
            <div className="min-w-0">
              {l.siteSlug ? (
                <Link href={`/admin/sites/${l.siteSlug}`} className="font-bold hover:underline">
                  {l.name}
                </Link>
              ) : (
                <p className="font-bold">{l.name}</p>
              )}
              <p className="truncate text-sm text-muted">{[l.ownerEmail, l.address].filter(Boolean).join(" · ")}</p>
            </div>
            <span className="text-sm text-muted">{day(l.createdAt)}</span>
          </li>
        ))}
      </Group>

      <Group title="Checkouts" count={r.claims.length} href={`/admin/claims?q=${enc}`}>
        {r.claims.map((c) => (
          <li key={c.id} className={row}>
            <div className="min-w-0">
              <p className="truncate font-bold">{c.email}</p>
              <Link href={`/admin/sites/${c.siteSlug}`} className="text-sm text-electric-deep hover:underline">
                {c.siteSlug}
              </Link>
            </div>
            <Pill tone={c.fulfilledAt ? "live" : "warn"}>{c.fulfilledAt ? "Paid" : "Not paid"}</Pill>
          </li>
        ))}
      </Group>

      <Group title="Outreach" count={r.outreach.length} href={`/admin/outreach?q=${enc}`}>
        {r.outreach.map((o) => (
          <li key={o.id} className={row}>
            <div className="min-w-0">
              <p className="truncate font-bold">{o.email}</p>
              <Link href={`/admin/sites/${o.siteSlug}`} className="text-sm text-electric-deep hover:underline">
                {o.siteSlug}
              </Link>
            </div>
            <Pill tone="plain">
              {o.campaign} · {o.status}
            </Pill>
          </li>
        ))}
      </Group>
    </AdminShell>
  );
}
