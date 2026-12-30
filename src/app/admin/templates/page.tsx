import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { DEMO_SITES } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import type { Industry } from "@/lib/types";
import { buildModel } from "@/templates/shared/model";
import { DESIGN_NAMES } from "@/templates/styles/names";
import { TRADE_STYLES } from "@/templates/styles/trades";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { str } from "../_components/Filters";

export default function TemplatesPage(props: PageProps<"/admin/templates">) {
  return (
    <Suspense>
      <Templates {...props} />
    </Suspense>
  );
}

interface Card {
  slug: string;
  industry: Industry;
  style: number;
  design: string;
  swatches: string[];
  servicePath: string | null;
}

/** Every template: each trade in each of its designs, shown on its fictional sample business. */
function cards(): Card[] {
  return DEMO_SITES.map((s) => {
    const style = s.content.style ?? 0;
    const def = TRADE_STYLES[s.industry].styles[style];
    const service = buildModel(s).services[0]?.slug;
    return {
      slug: s.slug,
      industry: s.industry,
      style,
      design: def ? DESIGN_NAMES[def.layout] : "Design",
      swatches: def && def.layout !== "bespoke" ? [def.theme.colors.primary, def.theme.colors.accent, def.theme.colors.bg] : [],
      servicePath: service ? `/s/${s.slug}/services/${service}` : null,
    };
  });
}

const chip = "inline-flex min-h-9 items-center rounded-full border-2 px-3.5 text-sm font-bold";

async function Templates({ searchParams }: PageProps<"/admin/templates">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const sp = await searchParams;
  const trade = str(sp.trade);
  const design = str(sp.design);
  const all = cards();
  const trades = [...new Set(all.map((c) => c.industry))].sort((a, b) => INDUSTRY_PROFILES[a].label.localeCompare(INDUSTRY_PROFILES[b].label));
  const designs = [...new Set(all.map((c) => c.design))].sort();
  const shown = all.filter((c) => (!trade || c.industry === trade) && (!design || c.design === design));
  const byTrade = trades.map((t) => ({ t, list: shown.filter((c) => c.industry === t).sort((a, b) => a.style - b.style) })).filter((g) => g.list.length);
  const href = (q: { trade?: string; design?: string }) => {
    const p = new URLSearchParams();
    if (q.trade) p.set("trade", q.trade);
    if (q.design) p.set("design", q.design);
    const s = p.toString();
    return (s ? `/admin/templates?${s}` : "/admin/templates") as "/admin/templates";
  };

  return (
    <AdminShell admin={admin} active="templates">
      <PageTitle
        title="Templates"
        intro={`${all.length} templates: ${trades.length} trades, each in several designs, shown on a fictional sample business. Owners pick their design from the Website page of their dashboard.`}
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Design">
          <Link href={href({ trade })} className={`${chip} ${!design ? "border-navy bg-navy text-white" : "border-line bg-white"}`}>
            All designs
          </Link>
          {designs.map((d) => (
            <Link key={d} href={href({ trade, design: d })} className={`${chip} ${design === d ? "border-navy bg-navy text-white" : "border-line bg-white hover:border-navy"}`}>
              {d}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Trade">
          <Link href={href({ design })} className={`${chip} ${!trade ? "border-navy bg-navy text-white" : "border-line bg-white"}`}>
            All trades
          </Link>
          {trades.map((t) => (
            <Link key={t} href={href({ trade: t, design })} className={`${chip} ${trade === t ? "border-navy bg-navy text-white" : "border-line bg-white hover:border-navy"}`}>
              {INDUSTRY_PROFILES[t].label}
            </Link>
          ))}
        </div>
      </div>

      {byTrade.length === 0 && <p className="text-muted">No templates match. Try another design or trade.</p>}

      {byTrade.map(({ t, list }) => (
        <section key={t} className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">
            {INDUSTRY_PROFILES[t].label} <span className="text-base font-semibold text-muted">· {list.length}</span>
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((c) => (
              <li key={c.slug} className="overflow-hidden rounded-2xl border border-line bg-white">
                <a href={`/s/${c.slug}`} target="_blank" rel="noopener" className="block">
                  <div
                    role="img"
                    aria-label={`${INDUSTRY_PROFILES[t].label}, ${c.design} design`}
                    className="aspect-[16/10] bg-surface bg-cover bg-top"
                    style={{ backgroundImage: `url(/samples/${c.slug}.jpg)` }}
                  />
                </a>
                <div className="flex flex-col gap-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-extrabold">
                      {c.design}
                    </p>
                    {c.swatches.length > 0 && (
                      <span className="flex gap-1" aria-hidden="true">
                        {c.swatches.map((s) => (
                          <span key={s} className="size-4 rounded-full ring-1 ring-line" style={{ background: s }} />
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold text-electric-deep">
                    <a href={`/s/${c.slug}`} target="_blank" rel="noopener" className="underline-offset-4 hover:underline">
                      Open site
                    </a>
                    {c.servicePath && (
                      <a href={c.servicePath} target="_blank" rel="noopener" className="underline-offset-4 hover:underline">
                        Service page
                      </a>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted">mysitezero.com/s/{c.slug}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </AdminShell>
  );
}
