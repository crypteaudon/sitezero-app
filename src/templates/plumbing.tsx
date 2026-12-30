import type { CSSProperties } from "react";
import type { Site } from "@/lib/types";
import { sans } from "./fonts";
import { buildModel, shows } from "./shared/model";
import { HeroQuote } from "./styles/layouts";
import { About, Areas, CallButton, Contact, Faq, Footer, Header, Img, Reviews, SectionTitle, ServiceName, Shell, Steps, TrustStrip, VISIT_STEPS, type Theme } from "./kit";

// "Copper run": a full-bleed photo hero, then a copper supply line that runs through the
// services list, with a fitting at each service like a run of pipe through the house.
export const theme: Theme = {
  display: sans("Outfit"),
  body: sans("Outfit"),
  colors: {
    bg: "#FFFFFF",
    surface: "#F1F6F8",
    ink: "#0A2A33",
    muted: "#4F6870",
    line: "#DDE7EA",
    primary: "#0E9FD8",
    onPrimary: "#FFFFFF",
    accent: "#C27A44",
    dark: "#0A2A33",
    onDark: "#FFFFFF",
  },
  radius: "18px",
};

const COPPER = "linear-gradient(180deg, #E2A877, #C27A44 40%, #A45F2E)";

export default function PlumbingTemplate({ site }: { site: Site }) {
  const m = buildModel(site);

  return (
    <Shell theme={theme} site={site} m={m}>
      <section id="top" className="relative isolate overflow-hidden bg-[#0A2A33] text-white">
        <Header m={m} tone="overlay" cta="Request a plumber" />
        <Img
          photo={m.hero}
          eager
          fill
          className="-z-10"
          overlay="linear-gradient(100deg, rgba(10,42,51,.94) 0%, rgba(10,42,51,.82) 45%, rgba(10,42,51,.25) 100%)"
          labelPos="under-header"
        />
        <div className="mx-auto grid max-w-7xl items-end gap-10 px-5 pb-20 pt-36 md:px-8 md:pb-28 md:pt-44 lg:grid-cols-[1.35fr_1fr]">
          <div data-reveal>
            <h1 className="display mt-6 max-w-4xl text-5xl leading-[0.98] md:text-7xl xl:text-[5.25rem]">
              {m.headline ?? `${m.city ? `${m.city}'s` : "Your"} plumber for leaks, clogs and everything in between.`}
            </h1>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-white/80">
              {m.subheadline ?? `Call ${m.name} and talk to someone who can help.`}
              {m.open24h ? " We pick up day and night, every day of the week." : ""}
            </p>
            <div className="cta-row mt-10 flex flex-wrap items-center gap-4">
              <CallButton m={m} />
            </div>
            <TrustStrip m={m} tone="dark" className="mt-8" />
          </div>
          <div data-reveal style={{ "--d": "140ms" } as CSSProperties}>
            <HeroQuote m={m} title="Request a plumber" />
          </div>
        </div>
      </section>

      {m.open24h && (
        <div className="bg-[#C27A44] text-white">
          <p className="mx-auto max-w-7xl px-5 py-3 text-center text-[15px] font-semibold md:px-8">
            Open 24 hours, 7 days a week{m.phone ? `: call ${m.phone}` : ""}
          </p>
        </div>
      )}

      <section id="services" className="mx-auto grid max-w-7xl gap-14 px-5 py-20 md:grid-cols-[1.2fr_1fr] md:px-8 md:py-28" aria-labelledby="services-title">
        <div>
          <SectionTitle id="services-title" title="Plumbing services" intro="From a dripping faucet to a new water heater." />
          <ol className="relative mt-12 pl-12" data-reveal="fade">
            <span aria-hidden="true" className="copper-line absolute bottom-6 left-[13px] top-2 w-[6px] rounded-full" style={{ background: COPPER }} />
            {m.services.map((s, i) => (
              <li key={s.title} className="relative pb-9 last:pb-0">
                <span
                  aria-hidden="true"
                  className="play-pop absolute -left-12 top-1 grid h-8 w-8 place-items-center rounded-full bg-white ring-[5px] ring-[#C27A44]"
                  style={{ "--d": `${250 + i * 220}ms` } as CSSProperties}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0E9FD8]" />
                </span>
                <div className="play-pop" style={{ "--d": `${300 + i * 220}ms` } as CSSProperties}>
                  <p className="display text-2xl">
                    <ServiceName s={s} />
                  </p>
                  <p className="mt-1.5 max-w-lg text-lg text-[var(--c-muted)]">{s.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="grid content-start gap-5 md:sticky md:top-24" data-reveal="scale">
          <Img photo={m.gallery[0]} className="aspect-[4/3] rounded-[18px]" />
          <Img photo={m.gallery[1]} className="aspect-[16/9] rounded-[18px]" />
        </div>
      </section>

      {shows(m, "steps") && (
        <section className="bg-[var(--c-dark)] text-white">
          <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
            <SectionTitle title="How it works" onDark />
            <div className="mt-12">
              <Steps steps={m.steps ?? VISIT_STEPS} onDark />
            </div>
          </div>
        </section>
      )}

      <About m={m} />

      <Reviews m={m} title="Customer reviews" />
      <Areas m={m} />
      <Contact m={m} cta="Request a plumber" title="Request a plumber" intro="Tell us what's leaking, clogged or broken and we'll get back to you." />
      <Faq m={m} title="Questions people ask" />
      <Footer m={m} />
    </Shell>
  );
}
