import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { DEMO_SITES } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { TRADES_NEXT } from "@/lib/marketing";
import type { Industry } from "@/lib/types";
import { previewPath } from "@/lib/urls";
import { BrowserFrame, FinalCta, Heading, Lede, wide } from "../_components/ui";

export const metadata: Metadata = {
  title: "Example websites | SiteZero",
  description: "See sample SiteZero websites for HVAC, plumbing, roofing, electrical and pest control businesses.",
};

const IDEAS: Record<Industry, string> = {
  hvac: "A cool-to-warm design with cooling and heating services side by side, and a comfort dial in the hero.",
  plumbing: "A full-width photo hero and a copper pipe that runs through the list of services.",
  roofing: "Bold type, a roofline across the hero, and a diagram of what a roof inspection covers.",
  electrical: "Services laid out like a breaker panel, with safety yellow used only where it means act now.",
  "pest-control": "A field-guide grid of common pests so homeowners can point at what they found.",
};

export default function ExamplesPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pb-10 pt-14 md:px-8 md:pt-20">
        <Heading as="h1" className="max-w-4xl">A design made for your trade.</Heading>
        <Lede className="mt-6">
          These samples use fictional businesses. Yours is built from your own Google listing: your name, phone, hours, rating and
          reviews.
        </Lede>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 md:px-8">
        <ul className="grid gap-16">
          {DEMO_SITES.map((s, i) => (
            <li key={s.slug} className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14" data-reveal>
              <Link href={previewPath(s.slug)} className={`group block ${i % 2 ? "lg:order-2" : ""}`}>
                <BrowserFrame slug={s.slug} industry={s.industry} className="transition-transform group-hover:-translate-y-1" />
              </Link>
              <div>
                <h2 className="text-4xl font-extrabold tracking-[-0.03em]" style={wide}>
                  {INDUSTRY_PROFILES[s.industry].label}
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-muted">{IDEAS[s.industry]}</p>
                <Link href={previewPath(s.slug)} className="mt-6 inline-block font-bold text-electric underline underline-offset-4">
                  Open the sample site
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <Heading>Coming next</Heading>
          <Lede className="mt-4">We&apos;re designing for more trades. Don&apos;t see yours? Send us a message from the chat.</Lede>
          <ul className="mt-10 flex flex-wrap gap-3">
            {TRADES_NEXT.map((t, i) => (
              <li key={t} className="rounded-full bg-surface px-5 py-2.5 text-[17px] font-semibold" data-reveal="scale" style={{ "--d": `${i * 50}ms` } as React.CSSProperties}>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FinalCta />
    </>
  );
}
