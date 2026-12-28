import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { DEMO_SITES, demoSlug } from "@/lib/demo-data";
import type { Industry } from "@/lib/types";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { FAQ_GENERAL, HOW_IT_WORKS, TRADES_LIVE } from "@/lib/marketing";
import { PLANS } from "@/lib/plans";
import { previewPath } from "@/lib/urls";
import { SpeedLines } from "../Wordmark";
import { Generator } from "./start/Generator";
import { ReceptionistArt, SiteArt, TextBackArt } from "./_components/FeatureArt";
import { Testimonials } from "./_components/Testimonials";
import { TradeCarousel } from "./_components/TradeCarousel";
import { FaqList, FinalCta, Heading, HeroStack, Lede, SecondaryLink, Steps, wide } from "./_components/ui";

/**
 * The homepage row of samples: one per trade, ordered so neighbors never share a look
 * (dark photo, light split, bold type, craft, planner). [trade, style index].
 */
const TRADE_SHOWCASE: [Industry, number][] = [
  ["roofing", 0],
  ["hvac", 0],
  ["flooring", 0],
  ["decks", 3],
  ["landscaping", 5],
  ["remodeling", 4],
  ["painting", 0],
  ["junk-removal", 2],
  ["carpet-cleaning", 3],
  ["plumbing", 4],
  ["garage-doors", 1],
  ["pest-control", 0],
  ["electrical", 2],
  ["pressure-washing", 3],
  ["handyman", 4],
  ["tree-service", 0],
  ["cleaning", 0],
  ["fencing", 0],
];

export const metadata: Metadata = {
  title: "SiteZero — Your website. Already built.",
  description:
    "SiteZero builds websites for home-service businesses, from HVAC and plumbing to painting, landscaping and cleaning, using their Google listing. See yours free in about a minute.",
};

const OLD_WAY = ["Discovery calls", "Mockups and wireframes", "Weeks of back-and-forth", "Paying before you see anything"];

const FEATURES = [
  {
    plan: "Site",
    title: "A website that gets you calls",
    body: "A design made for your trade, your Google reviews front and center, and a call button that's always one tap away on a phone.",
    art: <SiteArt />,
  },
  {
    plan: "Site + Leads",
    title: "Never lose a missed call",
    body: "Missed calls get an automatic text back. Customers can book online, and happy ones get a review request after the job.",
    art: <TextBackArt />,
  },
  {
    plan: "Site + AI",
    title: "An AI receptionist after hours",
    body: "Calls get answered and jobs get booked, day or night, plus a chat on your website that never sleeps.",
    art: <ReceptionistArt />,
  },
];

export default function HomePage() {
  const [hvac, plumbing, roofing] = DEMO_SITES;
  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-10 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-16">
        <div>
          <SpeedLines className="h-6 w-12 text-electric" />
          <Heading as="h1" className="mt-5">
            Your website.
            <br />
            Already built.
          </Heading>
          <Lede className="mt-6">
            Type your business name. We build your website from your Google listing in about a minute. See it first, pay only if you
            keep it.
          </Lede>
          <div data-generator-card className="mt-9 scroll-mt-28 rounded-[20px] bg-white p-4 shadow-[0_20px_50px_-24px_rgba(11,27,63,.35)] ring-1 ring-line md:p-6">
            <Generator />
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold text-muted">
            <li>Free preview</li>
            <li>No card needed</li>
            <li>Plans from $47/month</li>
          </ul>
        </div>
        <HeroStack
          className="h-[560px]"
          frames={[
            { slug: roofing.slug, industry: roofing.industry, pos: "right-0 top-0 w-[78%] rotate-[3deg]", depth: 8, float: "slow" },
            { slug: plumbing.slug, industry: plumbing.industry, pos: "left-0 top-28 w-[78%] -rotate-[2deg]", depth: 14, float: "med" },
            { slug: hvac.slug, industry: hvac.industry, pos: "bottom-0 right-6 w-[78%]", depth: 22, float: "slow" },
          ]}
        />
      </section>

      {/* Trades */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-5 py-6 md:px-8" data-reveal="fade">
          <p className="font-bold">Designs made for</p>
          <ul className="flex flex-wrap gap-2.5">
            {TRADES_LIVE.map((t, i) => (
              <li key={t} className="play-pop rounded-full bg-surface px-4 py-2 text-[15px] font-semibold" style={{ "--d": `${i * 70}ms` } as React.CSSProperties}>
                {t}
              </li>
            ))}
          </ul>
          
        </div>
      </section>

      {/* Built first */}
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-2">
          <div data-reveal>
            <Heading>We build it first. You decide after.</Heading>
            <p className="mt-6 max-w-lg text-xl leading-relaxed text-white/75">
              Most web designers start with a sales call. We start with your finished website, so you can see exactly what you&apos;re
              getting before you spend a dollar.
            </p>
          </div>
          <div className="grid gap-4 self-center sm:grid-cols-2">
            <div className="rounded-[20px] p-6 ring-1 ring-white/15" data-reveal style={{ "--d": "100ms" } as React.CSSProperties}>
              <p className="text-sm font-semibold text-white/60">The usual way</p>
              <ul className="mt-4 space-y-3">
                {OLD_WAY.map((o, i) => (
                  <li key={o} className="text-lg text-white/60">
                    <span className="strike" style={{ "--d": `${500 + i * 180}ms` } as React.CSSProperties}>
                      {o}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[20px] bg-electric p-6" data-reveal="scale" style={{ "--d": "1300ms" } as React.CSSProperties}>
              <p className="text-sm font-semibold text-white/80">With SiteZero</p>
              <p className="mt-4 text-2xl font-extrabold leading-tight" style={wide}>
                Your finished site, before you pay anything.
              </p>
              <p className="mt-3 text-white/85">Ready in about a minute.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
        <Heading>How it works</Heading>
        <div className="mt-12">
          <Steps steps={HOW_IT_WORKS} />
        </div>
      </section>

      {/* More than a website */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <Heading className="max-w-3xl">More than a website, when you&apos;re ready.</Heading>
          <Lede className="mt-5">Start with your site. Add tools that turn visitors and missed calls into booked jobs.</Lede>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <article key={f.title} className="flex flex-col rounded-[24px] bg-surface p-7" data-reveal style={{ "--d": `${i * 140}ms` } as React.CSSProperties}>
                {f.art}
                <p className="mt-7 text-sm font-bold text-electric">{f.plan}</p>
                <h3 className="mt-1 text-2xl font-extrabold leading-tight" style={wide}>
                  {f.title}
                </h3>
                <p className="mt-3 text-[17px] leading-relaxed text-muted">{f.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Examples: one sample per trade, each in a different design */}
      <section id="examples" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 md:px-8 md:py-28" aria-labelledby="examples-title">
        <Heading id="examples-title">A design for every trade</Heading>
        <Lede className="mt-4">One sample for each trade, each in its own design. Scroll to see them all, or open one to see the full site.</Lede>
        <TradeCarousel
          cards={TRADE_SHOWCASE.map(([industry, style]) => {
            const slug = demoSlug(industry, style);
            return { slug, href: previewPath(slug), trade: INDUSTRY_PROFILES[industry].label };
          })}
        />
      </section>

      <Testimonials />

      {/* Pricing teaser */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Heading>Simple pricing</Heading>
            <SecondaryLink href="/pricing">Compare plans</SecondaryLink>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PLANS.map((p, i) => (
              <div key={p.id} className={`rounded-[24px] p-7 ${p.popular ? "bg-navy text-white" : "bg-surface"}`} data-reveal style={{ "--d": `${i * 120}ms` } as React.CSSProperties}>
                <p className="text-xl font-extrabold">{p.name}</p>
                <p className="mt-3">
                  <span className="text-5xl font-extrabold" style={wide}>
                    ${p.monthly}
                  </span>
                  <span className={p.popular ? "text-white/70" : "text-muted"}> / month</span>
                </p>
                <p className={`mt-4 ${p.popular ? "text-white/80" : "text-muted"}`}>{p.summary}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-muted">No contract. $0 setup when you claim a site we built for you.</p>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <Heading>Questions</Heading>
          <Link href="/faq" className="mt-5 inline-block font-bold text-electric underline underline-offset-4">
            See all questions
          </Link>
        </div>
        <FaqList items={FAQ_GENERAL.slice(0, 4)} />
      </section>

      <FinalCta />
    </>
  );
}
