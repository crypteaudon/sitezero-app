import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { BASE_DEMOS, demoSlug } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { TRADES_NEXT } from "@/lib/marketing";
import type { Industry } from "@/lib/types";
import { previewPath } from "@/lib/urls";
import { TRADE_STYLES } from "@/templates/styles/trades";
import { BrowserFrame, FinalCta, Heading, Lede, wide } from "../_components/ui";

export const metadata: Metadata = {
  title: "Example websites | SiteZero",
  description: "Sample SiteZero websites for 18 home-service trades, with multiple designs for each trade.",
};

/** What makes each trade's designs its own. */
const IDEAS: Record<Industry, string> = {
  hvac: "A cool-to-warm design with a comfort dial, cooling and heating side by side.",
  plumbing: "A copper pipe that runs through the list of services.",
  roofing: "Bold type, a roofline hero and a diagram of what an inspection covers.",
  electrical: "Services laid out like a breaker panel.",
  "pest-control": "A field-guide grid of common pests homeowners can point at.",
  painting: "A finish guide, from flat to gloss, with where each one goes.",
  decks: "A diagram of what goes into a deck, from posts to railings.",
  remodeling: "The phases of a remodel and roughly how the time splits.",
  landscaping: "What a yard needs, season by season.",
  "garage-doors": "The four common door styles, drawn side by side.",
  flooring: "Material swatches to compare hardwood, vinyl, tile, carpet and laminate.",
  handyman: "A honey-do list that checks itself off, with a button to send yours.",
  cleaning: "Room-by-room lists of common requests.",
  "carpet-cleaning": "First aid for spills, before the cleaners arrive.",
  "junk-removal": "A truck bed piled with the things people ask to have hauled.",
  "tree-service": "A tree diagram explaining thinning, deadwood, clearance and stumps.",
  "pressure-washing": "Before-and-after illustrations for each surface.",
  fencing: "A chart of fence styles, from privacy to ornamental.",
};

const LAYOUT_NAMES = { bespoke: "Signature", split: "Bright", photo: "Photo-led", editorial: "Bold type", craft: "Craft", estate: "Estate", planner: "Planner" } as const;

export default function ExamplesPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pb-10 pt-14 md:px-8 md:pt-20">
        <Heading as="h1" className="max-w-4xl">Multiple designs for every trade.</Heading>
        <Lede className="mt-6">
          Each trade has multiple designs, so your site won&apos;t look like the competitor down the road. These samples use fictional
          businesses. Yours is built from your own Google listing: your name, phone, hours, rating and reviews.
        </Lede>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 md:px-8">
        <ul className="grid gap-16">
          {BASE_DEMOS.map((s) => (
            <li key={s.industry} className="border-t border-line pt-10" data-reveal>
              <div>
                <h2 className="text-3xl font-extrabold tracking-[-0.03em]" style={wide}>
                  {INDUSTRY_PROFILES[s.industry].label}
                </h2>
                <p className="mt-2 max-w-2xl text-lg leading-relaxed text-muted">{IDEAS[s.industry]}</p>
              </div>
              <ul className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-6">
                {TRADE_STYLES[s.industry].styles.map((style, i) => {
                  const slug = demoSlug(s.industry, i);
                  return (
                    <li key={slug}>
                      <Link href={previewPath(slug)} className="group block" aria-label={`${INDUSTRY_PROFILES[s.industry].label} sample, ${LAYOUT_NAMES[style.layout]} design`}>
                        <BrowserFrame slug={slug} className="transition-transform group-hover:-translate-y-1" />
                        <span className="mt-3 block font-bold group-hover:underline">{LAYOUT_NAMES[style.layout]}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <Heading>Coming next</Heading>
          <Lede className="mt-4">Don&apos;t see your trade? Send us a message from the chat.</Lede>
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
