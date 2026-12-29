import { Suspense } from "react";
import Link from "next/link";
import { demoSlug } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { siteUrl } from "@/lib/urls";
import type { Site } from "@/lib/types";
import { siteTheme } from "@/templates";
import { DESIGN_NAMES } from "@/templates/styles/names";
import { resolveStyle, TRADE_STYLES } from "@/templates/styles/trades";
import { dashHref, loadDashboard } from "./_data";
import { BrandColors } from "./_components/BrandColors";
import { CustomDesign } from "./_components/CustomDesign";
import { DesignPicker } from "./_components/DesignPicker";
import { Badge, Card, PageHeader, Shell, btn } from "./_components/Shell";
import { SignIn } from "./_components/SignIn";
import { Welcome } from "./_components/Welcome";
import { Overview } from "./_components/Overview";
import { listSiteLeads } from "@/lib/site-leads";
import { timezoneFor, upcomingAppointments } from "@/lib/ghl-api";

export default function WebsitePage(props: PageProps<"/dashboard">) {
  return (
    <Suspense>
      <Website {...props} />
    </Suspense>
  );
}

/** What's left before the site is finished, from what the owner has filled in. */
function checklist(site: Site) {
  const c = site.content;
  return [
    { done: Boolean(c.logo || site.business.logo), label: "Add your logo", href: "/dashboard/content" },
    { done: Boolean(c.photos?.length), label: "Add photos of your work", href: "/dashboard/content" },
    { done: Boolean(c.about), label: "Write a few lines about your business", href: "/dashboard/content" },
    { done: Boolean(c.services?.length), label: "Check your services", href: "/dashboard/content" },
    { done: Boolean(site.customDomain), label: "Connect your domain", href: "/dashboard/domain" },
  ];
}

async function Website({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn invalidLink={sp.link === "invalid"} />;
  const { site, embedded, session } = dash;

  const styles = TRADE_STYLES[site.industry].styles;
  const current = resolveStyle(site.slug, site.content.style, styles.length);
  const options = styles.map((s, i) => ({ index: i, name: DESIGN_NAMES[s.layout], thumb: `/samples/${demoSlug(site.industry, i)}.jpg` }));
  const url = siteUrl(site);
  const steps = checklist(site);
  const left = steps.filter((s) => !s.done).length;
  const live = site.status === "active";
  const design = siteTheme(site).colors;
  const booking = live && site.plan && site.plan !== "site" && site.ghlLocationId ? site.ghlLocationId : null;
  const [leads, appointments] = await Promise.all([
    live ? listSiteLeads(site.id, 50) : Promise.resolve([]),
    booking ? upcomingAppointments(booking, 7).catch(() => null) : Promise.resolve(null),
  ]);

  return (
    <Shell site={site} embedded={embedded} active="website" owner={session.via === "owner"}>
      <PageHeader title="Your website" intro={`${INDUSTRY_PROFILES[site.industry].label} website for ${site.business.name}. Changes you make here show on your site straight away.`}>
        <a href={url} target="_blank" rel="noopener" className={btn.primary}>
          View your site
        </a>
      </PageHeader>

      {live && !site.content.welcomedAt && <Welcome site={site} embedded={embedded} />}

      {live && <Overview site={site} embedded={embedded} leads={leads} unread={leads.filter((l) => !l.readAt).length} appointments={appointments} timezone={timezoneFor(site.business.region)} />}

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            {live ? <Badge tone="live">Live</Badge> : site.status === "cancelled" ? <Badge tone="warn">Paused</Badge> : <Badge tone="info">Preview</Badge>}
            <span className="break-all font-semibold">{url.replace(/^https?:\/\//, "")}</span>
          </div>
          <p className="mt-3 text-muted">
            {live
              ? "Your site is public. Edit your words and photos in Content, or change the design below."
              : site.status === "cancelled"
                ? "Your plan has ended, so your site is offline. Choose a plan to bring it back."
                : "This is your private preview. Choose a plan to put it live on your own domain."}
          </p>
          {!live && (
            <Link href={dashHref("/dashboard/plan", embedded)} className={`${btn.secondary} mt-5`}>
              See plans
            </Link>
          )}
        </Card>

        <Card>
          <h2 className="text-xl font-extrabold">{left ? `${left} ${left === 1 ? "step" : "steps"} to finish` : "Your site is all set"}</h2>
          <ul className="mt-4 flex flex-col gap-1">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={dashHref(s.href, embedded)} className="flex min-h-10 items-center gap-3 rounded-lg px-2 hover:bg-surface">
                  <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${s.done ? "bg-success text-white" : "border-2 border-line"}`}>
                    {s.done ? "✓" : ""}
                  </span>
                  <span className={s.done ? "text-muted line-through" : "font-semibold"}>{s.label}</span>
                  <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="text-xl font-extrabold">Design</h2>
        <p className="mt-1 mb-5 text-muted">Pick the look you like. Your words, photos and reviews move with you.</p>
        <DesignPicker options={options} current={current} />
      </Card>

      <Card>
        <h2 className="text-xl font-extrabold">Brand colors</h2>
        <p className="mt-1 mb-6 text-muted">Match your logo, truck or uniforms. Your colors stay when you change designs.</p>
        <BrandColors initial={site.content.brand} designPrimary={design.primary} designAccent={design.accent} />
      </Card>

      <Card dark>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-start">
          <div>
            <h2 className="text-2xl font-extrabold">Want a design made just for you?</h2>
            <p className="mt-2 text-[#C9D6F5]">
              Our designers can build a one-of-a-kind look around your brand, with extra pages or features you need. Tell us what you have in mind and we&apos;ll send you a quote. There&apos;s no
              charge to ask.
            </p>
          </div>
          <CustomDesign phone={site.business.phone} />
        </div>
      </Card>
    </Shell>
  );
}
