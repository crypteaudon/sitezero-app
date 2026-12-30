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
import { Overview } from "./_components/Overview";
import { listSiteLeads } from "@/lib/site-leads";
import { timezoneFor, upcomingAppointments } from "@/lib/ghl-api";
import { TEXTING_PLANS } from "@/lib/plans";
import { inbox } from "@/lib/messages";
import { siteStats } from "@/lib/site-stats";
import { StatsCard } from "./_components/StatsCard";
import { getOwnerEmail } from "@/lib/sites";
import { hasPassword } from "@/lib/owner-password";

export default function WebsitePage(props: PageProps<"/dashboard">) {
  return (
    <Suspense>
      <Website {...props} />
    </Suspense>
  );
}

/** The "Get your site ready" steps, from what the owner has done so far. Texting and booking only on plans that have them. */
/** `password`: whether the owner has one, or null when there is no owner email to attach it to. */
function checklist(site: Site, password: boolean | null) {
  const c = site.content;
  const texting = site.status === "active" && Boolean(site.plan && TEXTING_PLANS.includes(site.plan));
  const steps: { done: boolean; label: string; hint: string; href: string; waiting?: boolean }[] = [
    { done: Boolean(c.logo || site.business.logo), label: "Add your logo", hint: "It goes at the top of every page.", href: "/dashboard/content" },
    { done: Boolean(c.photos?.length), label: "Add photos of your work", hint: "Photos of real jobs win more calls than stock pictures.", href: "/dashboard/content" },
    { done: Boolean(c.about), label: "Tell customers about your business", hint: "A few lines on who you are and how you work.", href: "/dashboard/content#about" },
    { done: Boolean(c.services?.length), label: "Check your services", hint: "Make sure they match the jobs you want.", href: "/dashboard/content" },
  ];
  if (site.business.reviews?.length)
    steps.push({ done: Boolean(c.featuredReviews?.length), label: "Pick your best reviews", hint: "Choose the Google reviews your site shows first.", href: "/dashboard/content#reviews-edit-title" });
  if (texting) {
    steps.push({
      done: c.texting?.status === "in_review" || c.texting?.status === "approved",
      label: "Finish texting setup",
      hint: "Needed before missed-call text back and review requests can send.",
      href: "/dashboard/plan#texting",
    });
    steps.push({ done: Boolean(c.booking?.enabled), label: "Turn on online booking", hint: "Let visitors pick a time for an estimate.", href: "/dashboard/plan#booking" });
  }
  if (site.status === "active" && site.plan === "ai") {
    steps.push({
      done: Boolean(c.ai?.receptionistLiveAt),
      label: "Your AI receptionist goes live",
      hint: "We're setting it up for you and will send you a message when it's answering calls.",
      href: "/dashboard/messages",
      waiting: true,
    });
    steps.push({
      done: Boolean(c.ai?.firstReportAt),
      label: "Get your first AI visibility report",
      hint: "How ChatGPT, Gemini and Perplexity answer for your trade and town. We'll message you when it's ready.",
      href: "/dashboard/visibility",
      waiting: true,
    });
  }
  if (password !== null)
    steps.push({ done: password, label: "Create a password", hint: "Sign in any time without waiting for an email link.", href: "/dashboard/plan#password" });
  steps.push({ done: Boolean(site.customDomain), label: "Connect your domain", hint: "Search engines list your site once it's on your own domain.", href: "/dashboard/domain" });
  return steps;
}

async function Website({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn notice={sp.link === "invalid" ? "invalid" : undefined} />;
  const { site, embedded, session } = dash;

  const styles = TRADE_STYLES[site.industry].styles;
  const current = resolveStyle(site.slug, site.content.style, styles.length);
  const options = styles.map((s, i) => ({ index: i, name: DESIGN_NAMES[s.layout], thumb: `/samples/${demoSlug(site.industry, i)}.jpg` }));
  const url = siteUrl(site);
  const ownerEmail = await getOwnerEmail(site.id);
  const steps = checklist(site, ownerEmail ? await hasPassword(ownerEmail) : null);
  const stats = site.status === "active" ? await siteStats(site.id) : null;
  const left = steps.filter((s) => !s.done).length;
  const live = site.status === "active";
  const design = siteTheme(site).colors;
  const booking = live && site.plan && site.plan !== "site" && site.ghlLocationId ? site.ghlLocationId : null;
  const [leads, appointments, messages] = await Promise.all([
    live ? listSiteLeads(site.id, 50) : Promise.resolve([]),
    booking ? upcomingAppointments(booking, 7).catch(() => null) : Promise.resolve(null),
    inbox(site.id, 20).catch(() => []),
  ]);
  const unread = messages.filter((m) => !m.readAt);
  const newest = unread[0];
  const unreadCount = unread.length;

  const checklistCard = (
        <Card>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">{left ? "Get your site ready" : "Your site is all set"}</h2>
              <p className="mt-1 text-muted">
                {left ? `${steps.length - left} of ${steps.length} done. Tap a step to finish it.` : "Every step is done. Nice work."}
              </p>
            </div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={steps.length - left}>
            <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${((steps.length - left) / steps.length) * 100}%` }} />
          </div>
          <ul className="mt-5 grid gap-1 md:grid-cols-2 md:gap-x-6">
            {[...steps.filter((s) => !s.done && !s.waiting), ...steps.filter((s) => !s.done && s.waiting), ...steps.filter((s) => s.done)].map((s) => (
              <li key={s.label}>
                <Link href={dashHref(s.href, embedded)} className="flex min-h-12 items-start gap-3 rounded-lg px-2 py-2 hover:bg-surface">
                  <span aria-hidden="true" className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${s.done ? "bg-success text-white" : "border-2 border-line"}`}>
                    {s.done ? "✓" : ""}
                  </span>
                  <span className="flex flex-col">
                    <span className={s.done ? "text-muted line-through" : "font-semibold"}>
                      {s.label}
                      {!s.done && s.waiting && <span className="ml-2 rounded-full bg-sky px-2 py-0.5 text-xs font-bold text-electric-deep">We&apos;re on it</span>}
                    </span>
                    {!s.done && <span className="text-sm text-muted">{s.hint}</span>}
                  </span>
                  <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
  );

  return (
    <Shell site={site} embedded={embedded} active="website" owner={session.via === "owner"}>
      <PageHeader title="Your website" intro={`${INDUSTRY_PROFILES[site.industry].label} website for ${site.business.name}. Changes you make here show on your site straight away.`}>
        <a href={url} target="_blank" rel="noopener" className={btn.primary}>
          View your site
        </a>
      </PageHeader>

      {left > 0 && checklistCard}

      {live && <Overview site={site} embedded={embedded} leads={leads} unread={leads.filter((l) => !l.readAt).length} appointments={appointments} timezone={timezoneFor(site.business.region)} />}

      {stats && <StatsCard stats={stats} />}

      {newest && (
        <Card className="border-l-4 border-l-electric">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-bold text-electric">New message from SiteZero</p>
              <h2 className="mt-1 text-xl font-extrabold">{newest.title}</h2>
              <p className="mt-1 line-clamp-2 max-w-2xl text-muted">{newest.body}</p>
            </div>
            <Link href={dashHref("/dashboard/messages", embedded)} className={btn.secondary}>
              {unreadCount > 1 ? `Read ${unreadCount} messages` : "Read message"}
            </Link>
          </div>
        </Card>
      )}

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

      {left === 0 && checklistCard}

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
