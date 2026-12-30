import type { CSSProperties } from "react";
import type { Site } from "@/lib/types";
import { sans, serif } from "./fonts";
import { buildModel, shows } from "./shared/model";
import { SPECIMENS } from "./shared/specimens";
import { About, Areas, CallButton, Contact, Faq, Footer, Header, Img, Reviews, SectionTitle, ServiceName, Shell, Steps, TrustStrip, VISIT_STEPS, type Theme } from "./kit";

// "Field guide": pests are shown as specimen plates so a homeowner can point at what they
// found. An editorial serif for headlines, a calm home-and-garden palette around it.
export const theme: Theme = {
  display: serif("DM Serif Display"),
  body: sans("DM Sans"),
  colors: {
    bg: "#FFFFFF",
    surface: "#EFF5F0",
    ink: "#14281D",
    muted: "#4E6357",
    line: "#DCE6DE",
    primary: "#1F5135",
    onPrimary: "#FFFFFF",
    accent: "#E9A23B",
    dark: "#14281D",
    onDark: "#FFFFFF",
  },
  displayWeight: 400,
  radius: "20px",
};

export default function PestControlTemplate({ site }: { site: Site }) {
  const m = buildModel(site);

  return (
    <Shell theme={theme} site={site} m={m}>
      <Header m={m} cta="Book an inspection" />

      <section id="top" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-10 md:grid-cols-[1.05fr_1fr] md:px-8 md:pb-24 md:pt-16">
        <div data-reveal>
          <h1 className="display mt-6 text-6xl leading-[0.98] md:text-[5.75rem]">
            {m.headline ?? "Found something crawling? We can help."}
          </h1>
          <p className="mt-6 max-w-lg text-xl leading-relaxed text-[var(--c-muted)]">
            {m.subheadline ?? `${m.name} treats homes${m.city ? ` in and around ${m.city}` : ""} for ants, roaches, termites, rodents and more.`}
          </p>
          <div className="cta-row mt-9 flex flex-wrap items-center gap-4">
            <CallButton m={m} />
            <a href="#request" className="rounded-[12px] px-6 py-4 text-lg font-bold text-[var(--c-primary-ink)] ring-2 ring-[var(--c-primary)] hover:bg-[var(--c-surface)]">
              Book an inspection
            </a>
          </div>
          <TrustStrip m={m} className="mt-8" />
        </div>
        <div className="relative" data-reveal="scale" style={{ "--d": "120ms" } as CSSProperties}>
          <Img photo={m.hero} eager className="aspect-[4/5] rounded-[28px]" labelPos="tl" />
          <div className="absolute -bottom-6 -left-4 flex gap-3 md:-left-10">
            {SPECIMENS.slice(0, 3).map((s, i) => (
              <span key={s.name} className={`${i % 2 ? "float-med" : "float-slow"} grid h-20 w-20 place-items-center rounded-[18px] bg-white shadow-[0_12px_30px_rgba(20,40,29,.16)]`} style={{ animationDelay: `${-i * 1.3}s` }} aria-hidden="true">
                <svg viewBox="0 0 100 84" className="h-12 w-auto text-[#1F5135]">{s.svg}</svg>
              </span>
            ))}
          </div>
        </div>
      </section>

      {shows(m, "feature") && (
        <section className="bg-[var(--c-surface)]" aria-labelledby="pests-title">
          <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
            <SectionTitle id="pests-title" title="Pests we treat" intro="Find what you're seeing below, or call and tell us what you found." />
            <ul className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
              {SPECIMENS.map((s, i) => (
                <li key={s.name} className="rounded-[20px] bg-white p-6 md:p-8" data-reveal style={{ "--d": `${(i % 3) * 110}ms` } as CSSProperties}>
                  <div className="flex items-start justify-between">
                    <span className="text-sm font-medium text-[var(--c-muted)]">No. {i + 1}</span>
                    <span className="text-sm italic text-[var(--c-muted)]">{s.latin}</span>
                  </div>
                  <svg viewBox="0 0 100 84" className="mx-auto my-6 h-24 w-auto text-[#1F5135] md:h-32" aria-hidden="true">{s.svg}</svg>
                  <p className="display text-3xl">{s.name}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section id="services" className="mx-auto grid max-w-7xl gap-14 px-5 py-20 md:grid-cols-[1fr_1.3fr] md:px-8 md:py-28" aria-labelledby="services-title">
        <div>
          <SectionTitle id="services-title" title="Services" intro="One-time treatments and ongoing protection for your home and yard." />
          <Img photo={m.gallery[0]} className="mt-10 aspect-[4/3] rounded-[20px]" />
        </div>
        <dl className="grid content-start gap-x-10 sm:grid-cols-2" data-reveal="fade">
          {m.services.map((s) => (
            <div key={s.title} className="border-t border-[var(--c-line)] py-6">
              <dt className="display text-2xl">
                <ServiceName s={s} />
              </dt>
              <dd className="mt-2 text-[17px] leading-relaxed text-[var(--c-muted)]">{s.description}</dd>
            </div>
          ))}
        </dl>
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

      <Reviews m={m} title="From our customers" />
      <Areas m={m} />
      <Contact m={m} cta="Book an inspection" title="Book an inspection" intro="Tell us what you're seeing and where, and we'll set up a visit." />
      <Faq m={m} title="Good to know" />
      <Footer m={m} />
    </Shell>
  );
}
