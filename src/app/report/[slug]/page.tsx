import type { Metadata } from "next";
import { Suspense } from "react";
import { gaps } from "@/lib/audit-report";
import { getClaimToken, getSiteBySlug } from "@/lib/sites";
import type { SiteAuditCheck } from "@/lib/types";
import { claimUrl, previewUrl } from "@/lib/urls";
import Link from "next/link";
import { Heading, PrimaryLink, SecondaryLink, wide } from "../../(marketing)/_components/ui";
import { brand } from "../../brand-font";
import { Wordmark } from "../../Wordmark";

export const metadata: Metadata = { title: "Website report | SiteZero", robots: { index: false, follow: false } };

export default function ReportPage(props: PageProps<"/report/[slug]">) {
  return (
    <div className={`${brand.variable} min-h-dvh bg-surface font-brand text-navy`}>
      <header className="mx-auto flex max-w-5xl items-center px-5 pt-6 md:px-8">
        <Link href="/" aria-label="SiteZero home">
          <Wordmark />
        </Link>
      </header>
      <main>
        <Suspense fallback={<div className="min-h-[60vh]" />}>
          <Report {...props} />
        </Suspense>
      </main>
    </div>
  );
}

const STATUS = {
  pass: { text: "Good", cls: "bg-success/10 text-success" },
  partial: { text: "Needs a fix", cls: "bg-warning/10 text-warning" },
  fail: { text: "Missing", cls: "bg-danger/10 text-danger" },
} as const;

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function Gauge({ score, label, small = false }: { score: number; label?: string; small?: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? "var(--color-success)" : score >= 50 ? "var(--color-warning)" : "var(--color-danger)";
  return (
    <svg viewBox="0 0 120 120" className={`${small ? "h-28 w-28" : "h-36 w-36"} shrink-0`} role="img" aria-label={`${label ? `${label}: ` : ""}${score} out of 100`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-line)" strokeWidth="10" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="66" textAnchor="middle" className="fill-navy text-[30px] font-extrabold">
        {score}
      </text>
      <text x="60" y="86" textAnchor="middle" className="fill-muted text-[11px]">
        out of 100
      </text>
    </svg>
  );
}

function CheckList({ checks, failText }: { checks: SiteAuditCheck[]; failText?: string }) {
  return (
    <ul className="mt-8 divide-y divide-line border-y border-line">
      {checks.map((c) => (
        <li key={c.id} className="grid gap-2 py-6 md:grid-cols-[1fr_auto] md:gap-8">
          <div>
            <p className="text-xl font-bold">{c.title}</p>
            <p className="mt-2 text-[17px] leading-relaxed text-muted">{c.finding}</p>
            <p className="mt-2 text-[17px] leading-relaxed">
              <span className="font-semibold">Fix: </span>
              {c.recommendation}
            </p>
          </div>
          <div className="flex items-start gap-3 md:flex-col md:items-end">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS[c.status].cls}`}>{c.status === "fail" && failText ? failText : STATUS[c.status].text}</span>
            <span className="text-sm text-muted">
              {Math.round(c.score)} of {c.weight} points
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

async function Report({ params }: PageProps<"/report/[slug]">) {
  const { slug } = await params;
  const site = await getSiteBySlug(slug);
  const audit = site?.content.audit;
  if (!site || !audit || site.content.removedAt) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-24 md:px-8">
        <Heading as="h1">This report isn&apos;t available</Heading>
        <p className="mt-6 text-xl text-muted">The link may be old, or the report was removed.</p>
      </section>
    );
  }
  const design = site.content.design;
  const todo = gaps(audit);
  const designTodo = design ? design.checks.filter((c) => c.status !== "pass") : [];
  const designDone = design ? design.checks.filter((c) => c.status === "pass") : [];
  const done = audit.checks.filter((c) => c.status === "pass");
  const live = site.status === "active";
  const token = live ? null : await getClaimToken(slug);
  const checked = new Date(audit.checkedAt);

  return (
    <>
      <section className="mx-auto max-w-5xl px-5 pb-14 pt-14 md:px-8 md:pt-20">
        <p className="text-lg text-muted">Free website report for {site.business.name}</p>
        <div className="mt-6 flex flex-col gap-8 md:flex-row md:items-center">
          {design ? (
            <div className="flex shrink-0 gap-6">
              <figure className="flex flex-col items-center gap-1">
                <Gauge score={audit.score} label="Google and AI readiness" small />
                <figcaption className="text-center text-sm font-semibold leading-tight">Google &amp; AI<br />readiness</figcaption>
              </figure>
              <figure className="flex flex-col items-center gap-1">
                <Gauge score={design.score} label="Design" small />
                <figcaption className="text-center text-sm font-semibold leading-tight">Design<br />&nbsp;</figcaption>
              </figure>
            </div>
          ) : (
            <Gauge score={audit.score} />
          )}
          <div>
            <Heading as="h1" className="!text-[2.6rem] md:!text-[3.6rem]">
              {design ? `${host(audit.url)}: ${audit.score} for Google and AI, ${design.score} for design` : `${host(audit.url)} scored ${audit.score} out of 100`}
            </Heading>
            <p className="mt-4 max-w-2xl text-xl leading-relaxed text-muted">
              {todo.length === 0
                ? "Every Google and AI check passed."
                : `${todo.length} of ${audit.checks.length} Google and AI checks need attention. These decide whether Google and AI search tools like ChatGPT can read your site, and whether visitors can reach you.`}
              {design && ` The design score is how the home page looks to a visitor on a computer and a phone${designTodo.length ? `: ${designTodo.length} of ${design.checks.length} things could be better` : ", and it holds up well"}.`}
            </p>
            {!Number.isNaN(checked.getTime()) && (
              <p className="mt-3 text-sm text-muted">Checked {checked.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
            )}
          </div>
        </div>
        {!live && (
          <div className="mt-10 flex flex-wrap gap-3">
            <PrimaryLink href={previewUrl(slug)}>See the rebuilt site</PrimaryLink>
            <SecondaryLink href={claimUrl(slug, token ?? undefined)}>Put it live</SecondaryLink>
          </div>
        )}
      </section>

      {todo.length > 0 && (
        <section className="bg-white">
          <div className="mx-auto max-w-5xl px-5 py-16 md:px-8">
            <h2 className="text-3xl font-extrabold tracking-[-0.02em]" style={wide}>
              {design ? "What to fix for Google and AI" : "What to fix"}
            </h2>
            <CheckList checks={todo} />
            {!live && <p className="mt-8 text-lg text-muted">Once it goes live, the rebuilt site covers every item on this list.</p>}
          </div>
        </section>
      )}

      {design && designTodo.length > 0 && (
        <section className={todo.length > 0 ? "" : "bg-white"}>
          <div className="mx-auto max-w-5xl px-5 py-16 md:px-8">
            <h2 className="text-3xl font-extrabold tracking-[-0.02em]" style={wide}>
              How it looks to visitors
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-muted">Your home page on a computer and on a phone, judged the way a homeowner choosing a contractor would.</p>
            <CheckList checks={designTodo} failText="Needs work" />
            {!live && <p className="mt-8 text-lg text-muted">The rebuilt site was designed with each of these in mind.</p>}
          </div>
        </section>
      )}

      {(done.length > 0 || designDone.length > 0) && (
        <section className="mx-auto max-w-5xl px-5 py-16 md:px-8">
          <h2 className="text-3xl font-extrabold tracking-[-0.02em]" style={wide}>
            Already in good shape
          </h2>
          <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {[...done, ...designDone].map((c) => (
              <li key={c.id} className="flex items-center gap-3 text-lg">
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS.pass.cls}`}>{STATUS.pass.text}</span>
                {c.title}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
