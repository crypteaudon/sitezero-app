import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { FAQ_BILLING } from "@/lib/marketing";
import { PLANS, SCREENER, WINTER_PAUSE } from "@/lib/plans";
import { FaqList, FinalCta, Heading, Lede, PrimaryLink, wide } from "../_components/ui";

export const metadata: Metadata = {
  title: "Pricing | SiteZero",
  description: "SiteZero plans start at $47 a month. No contract, and $0 setup when you claim a site we built for you.",
};

type Cell = boolean | string;
const ROWS: { label: string; values: [Cell, Cell, Cell] }[] = [
  { label: "Website designed for your trade", values: [true, true, true] },
  { label: "Hosting and security (SSL)", values: [true, true, true] },
  { label: "Your domain, registered in your name", values: [true, true, true] },
  { label: "Google reviews on your site", values: [true, true, true] },
  { label: "Contact form and lead inbox", values: [true, true, true] },
  { label: "SEO built in (titles, sitemap, structured data)", values: [true, true, true] },
  { label: "Open to AI search (ChatGPT, Google AI, Perplexity)", values: [true, true, true] },
  { label: "Missed-call text back", values: [false, true, true] },
  { label: "Online booking with calendar sync", values: [false, true, true] },
  { label: "Review requests after each job", values: [false, true, true] },
  { label: "Estimates, invoices and payments", values: [false, true, true] },
  { label: "A page for each service", values: [false, true, true] },
  { label: "AI receptionist for calls", values: [false, false, true] },
  { label: "24/7 website chat", values: [false, false, true] },
  { label: "New blog post every week", values: [false, true, true] },
  { label: "Monthly AI visibility report", values: [false, false, true] },
];

function Mark({ v }: { v: Cell }) {
  if (typeof v === "string") return <span>{v}</span>;
  return v ? (
    <span className="text-electric">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mx-auto">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      <span className="sr-only">Included</span>
    </span>
  ) : (
    <span className="text-line">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Not included</span>
    </span>
  );
}

export default function PricingPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-14 md:px-8 md:pt-20">
        <Heading as="h1" className="max-w-4xl">Simple plans. No contract.</Heading>
        <Lede className="mt-6">See your site free first. When you&apos;re ready to go live, pick the plan that fits how you work.</Lede>

        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {PLANS.map((p, i) => (
            <article
              key={p.id}
              data-reveal
              style={{ "--d": `${i * 120}ms` } as React.CSSProperties}
              className={`relative flex flex-col rounded-[24px] p-8 ${p.popular ? "bg-navy text-white shadow-[0_30px_60px_-30px_rgba(11,27,63,.7)]" : "bg-white ring-1 ring-line"}`}
            >
              {p.popular && <span className="absolute -top-3 left-8 rounded-full bg-electric px-3 py-1 text-sm font-bold text-white">Most popular</span>}
              <h2 className="text-2xl font-extrabold" style={wide}>
                {p.name}
              </h2>
              <p className="mt-4">
                <span className="text-6xl font-extrabold" style={wide}>
                  ${p.monthly}
                </span>
                <span className={p.popular ? "text-white/70" : "text-muted"}> / month</span>
              </p>
              <p className={`mt-2 text-sm ${p.popular ? "text-white/70" : "text-muted"}`}>or ${(p.monthly * 10).toLocaleString("en-US")} / year (2 months free)</p>
              <ul className="mt-7 flex-1 space-y-3">
                {p.includes.map((i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden="true" className={p.popular ? "text-volt" : "text-electric"}>
                      ✓
                    </span>
                    {i}
                  </li>
                ))}
              </ul>
              {p.popular ? (
                <Link href="/start" className="mt-8 inline-flex w-full justify-center rounded-xl bg-white px-6 py-4 text-lg font-bold text-navy hover:bg-sky">
                  Build my site free
                </Link>
              ) : (
                <PrimaryLink href="/start" className="mt-8 w-full">
                  Build my site free
                </PrimaryLink>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 md:px-8">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-[24px] bg-electric p-8 text-white md:p-10" data-reveal>
            <p className="text-5xl font-extrabold" style={wide}>
              $0 setup
            </p>
            <p className="mt-3 text-lg text-white/85">When you claim a site we already built for you. Your site is ready, so there&apos;s nothing to set up.</p>
          </div>
          <div className="rounded-[24px] bg-white p-8 ring-1 ring-line md:p-10" data-reveal style={{ "--d": "120ms" } as React.CSSProperties}>
            <p className="text-2xl font-extrabold" style={wide}>
              Want us to customize it?
            </p>
            <p className="mt-3 text-lg text-muted">
              Add the done-for-you option and we&apos;ll add your photos, services and service areas before launch. One-time fee:
            </p>
            <ul className="mt-5 grid grid-cols-3 gap-3 text-center">
              {PLANS.map((p) => (
                <li key={p.id} className="rounded-xl bg-surface px-3 py-4">
                  <span className="block text-sm text-muted">{p.name}</span>
                  <span className="text-xl font-extrabold">${p.setup}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-[1.4fr_1fr]">
          <div className="rounded-[24px] bg-navy p-8 text-white md:p-10" data-reveal>
            <p className="text-sm font-semibold text-volt">Add-on for any plan</p>
            <p className="mt-2 text-2xl font-extrabold" style={wide}>
              {SCREENER.name}: ${SCREENER.monthly}/mo
            </p>
            <p className="mt-3 text-lg text-[#C9D6F5]">{SCREENER.summary} Included in Site + AI.</p>
            <ul className="mt-5 grid gap-2 text-[16px] sm:grid-cols-2">
              {SCREENER.includes.map((i) => (
                <li key={i} className="flex gap-2.5">
                  <span aria-hidden="true" className="font-bold text-volt">✓</span>
                  {i}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[24px] bg-white p-8 ring-1 ring-line md:p-10" data-reveal style={{ "--d": "120ms" } as React.CSSProperties}>
            <p className="text-sm font-semibold text-muted">For lawn care</p>
            <p className="mt-2 text-2xl font-extrabold" style={wide}>
              Winter pause: ${WINTER_PAUSE.monthly}/mo
            </p>
            <p className="mt-3 text-lg text-muted">
              Pause for up to {WINTER_PAUSE.maxMonths} months in the slow season. Your website, domain and reviews stay up; lead tools switch off until spring.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <Heading>Compare plans</Heading>
          <div className="mt-12 overflow-x-auto" data-reveal="fade">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-navy">
                  <th scope="col" className="py-4 pr-4 font-semibold text-muted">
                    Feature
                  </th>
                  {PLANS.map((p) => (
                    <th key={p.id} scope="col" className="w-40 px-4 py-4 text-center text-lg font-extrabold">
                      {p.name}
                      <span className="block text-sm font-semibold text-muted">${p.monthly}/mo</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.label} className="border-b border-line">
                    <th scope="row" className="py-4 pr-4 font-semibold">
                      {r.label}
                    </th>
                    {r.values.map((v, i) => (
                      <td key={i} className="px-4 py-4 text-center">
                        <Mark v={v} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1.6fr]">
        <Heading>Billing questions</Heading>
        <FaqList items={FAQ_BILLING} />
      </section>

      <FinalCta />
    </>
  );
}
