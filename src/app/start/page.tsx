import type { Metadata } from "next";
import Link from "next/link";
import { DEMO_SITES } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { previewPath } from "@/lib/urls";
import { SpeedLines, Wordmark } from "../Wordmark";
import { Generator } from "./Generator";

export const metadata: Metadata = {
  title: "Build your website free | SiteZero",
  description: "Type your business name and SiteZero builds your website from your Google listing in about a minute.",
};

const wide = { fontStretch: "112%" } as const;

/** A sample site in a minimal browser frame. */
function BrowserFrame({ slug, industry, className = "" }: { slug: string; industry: string; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[14px] bg-white shadow-[0_30px_60px_-20px_rgba(11,27,63,.35)] ring-1 ring-navy/10 ${className}`}>
      <div className="flex items-center gap-1.5 border-b border-line bg-surface px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="ml-2 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-muted">{slug}.sitezero.site</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/samples/${industry}.jpg`} alt="" className="block aspect-[3/2] w-full object-cover object-top" />
    </div>
  );
}

const STEPS = [
  { title: "Type your business name", body: "We find your listing on Google: your phone, hours, rating and reviews." },
  { title: "Add your email", body: "So we can send you the link. No card, no call." },
  { title: "See your site", body: "A finished site with a design made for your trade. Claim it when you're ready." },
];

export default function StartPage() {
  const [hvac, plumbing, roofing] = DEMO_SITES;
  return (
    <div className="min-h-dvh overflow-x-clip bg-surface font-brand text-navy">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 md:px-8">
        <Link href="/" aria-label="SiteZero home">
          <Wordmark />
        </Link>
        <a href="#samples" className="font-semibold text-muted hover:text-navy">
          See sample sites
        </a>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-8 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-14">
          <div>
            <SpeedLines className="h-6 w-12 text-electric" />
            <h1 className="mt-5 text-[3.4rem] font-extrabold leading-[0.95] tracking-[-0.03em] md:text-[5.5rem]" style={wide}>
              Your website.
              <br />
              Already built.
            </h1>
            <p className="mt-6 max-w-lg text-xl leading-relaxed text-muted">
              Type your business name. We build your site from your Google listing in about a minute, free.
            </p>

            <div className="mt-9 rounded-[20px] bg-white p-4 shadow-[0_20px_50px_-24px_rgba(11,27,63,.35)] ring-1 ring-line md:p-6">
              <Generator />
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold text-muted">
              <li>Free preview</li>
              <li>No card needed</li>
              <li>Plans from $47/month when you go live</li>
            </ul>
          </div>

          {/* stacked sample sites */}
          <div className="relative hidden h-[560px] lg:block" aria-hidden="true">
            <BrowserFrame slug={roofing.slug} industry={roofing.industry} className="absolute right-0 top-0 w-[78%] rotate-[3deg]" />
            <BrowserFrame slug={plumbing.slug} industry={plumbing.industry} className="absolute left-0 top-28 w-[78%] -rotate-[2deg]" />
            <BrowserFrame slug={hvac.slug} industry={hvac.industry} className="absolute bottom-0 right-6 w-[78%]" />
          </div>
        </section>

        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
            <h2 className="text-4xl font-extrabold leading-tight tracking-[-0.02em] md:text-6xl" style={wide}>
              How it works
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="border-t-2 border-navy pt-5">
                  <span className="text-5xl font-extrabold text-electric" style={wide}>{i + 1}</span>
                  <p className="mt-3 text-xl font-bold">{s.title}</p>
                  <p className="mt-2 text-[17px] leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="samples" className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="samples-title">
          <h2 id="samples-title" className="text-4xl font-extrabold leading-tight tracking-[-0.02em] md:text-6xl" style={wide}>
            A design made for your trade
          </h2>
          <p className="mt-4 max-w-xl text-lg text-muted">Each trade gets its own look. Open a sample to see a full site.</p>
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_SITES.map((s) => (
              <li key={s.slug}>
                <Link href={previewPath(s.slug)} className="group block">
                  <BrowserFrame slug={s.slug} industry={s.industry} className="transition-transform group-hover:-translate-y-1" />
                  <p className="mt-4 text-xl font-bold group-hover:text-electric">{INDUSTRY_PROFILES[s.industry].label}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted md:px-8">
          <Wordmark />
          <p>SiteZero, LLC, Atlanta, GA</p>
        </div>
      </footer>
    </div>
  );
}
