import type { CSSProperties } from "react";
import type { Site } from "@/lib/types";
import { condensed, sans } from "./fonts";
import { buildModel, shows } from "./shared/model";
import { About, Areas, CallButton, Contact, Faq, Footer, Header, Img, Reviews, SectionTitle, ServiceName, Shell, Steps, TrustStrip, VISIT_STEPS, type Theme } from "./kit";

// "Gable": bold uppercase type over a full-bleed photo, a gable peak where the hero meets the
// page, an inspection diagram of a roof, and services laid out as photo tiles.
export const theme: Theme = {
  display: condensed("Anton"),
  body: sans("Figtree"),
  displayCase: "upper",
  colors: {
    bg: "#FFFFFF",
    surface: "#F2F2EF",
    ink: "#16191C",
    muted: "#5B636B",
    line: "#E2E2DD",
    primary: "#F2600C",
    onPrimary: "#FFFFFF",
    accent: "#F2600C",
    dark: "#16191C",
    onDark: "#FFFFFF",
  },
  displayWeight: 400,
  displayTracking: "0.01em",
  radius: "10px",
};

const CHECKS = [
  { label: "Ridge & vents", body: "Airflow and the seal along the peak", x: 50, y: 14 },
  { label: "Shingles", body: "Missing, curling or worn shingles", x: 31, y: 44 },
  { label: "Flashing", body: "Around chimneys, walls and skylights", x: 71, y: 38 },
  { label: "Gutters", body: "Drainage away from the roof edge", x: 14, y: 78 },
];

function RoofDiagram() {
  return (
    <div className="relative aspect-[5/3] w-full">
      <svg viewBox="0 0 500 300" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M30 230 L250 40 L470 230 Z" fill="#2A2F35" />
        {Array.from({ length: 8 }, (_, i) => {
          const y = 64 + i * 21;
          const half = ((y - 40) / 190) * 220;
          return <line key={i} x1={250 - half} y1={y} x2={250 + half} y2={y} stroke="#16191C" strokeWidth="3" />;
        })}
        <rect x="345" y="85" width="34" height="62" fill="#16191C" />
        <path d="M340 147 H384" stroke="#F2600C" strokeWidth="5" />
        <rect x="225" y="31" width="50" height="11" rx="3" fill="#16191C" />
        <rect x="20" y="230" width="460" height="14" rx="3" fill="#16191C" />
      </svg>
      {CHECKS.map((c, i) => (
        <span
          key={c.label}
          className="play-pop absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F2600C] px-3 py-1 text-sm font-bold text-white shadow-lg ring-4 ring-white"
          style={{ left: `${c.x}%`, top: `${c.y}%`, "--d": `${300 + i * 200}ms` } as CSSProperties}
        >
          {c.label}
        </span>
      ))}
    </div>
  );
}

export default function RoofingTemplate({ site }: { site: Site }) {
  const m = buildModel(site);
  const tilePhotos = [m.gallery[0], undefined, m.gallery[1], undefined, m.gallery[2], undefined];

  return (
    <Shell theme={theme} site={site} m={m}>
      <section id="top" className="relative isolate overflow-hidden text-white">
        <Header m={m} tone="overlay" cta="Get an inspection" />
        <Img photo={m.hero} eager fill className="-z-10" overlay="linear-gradient(180deg, rgba(22,25,28,.55) 0%, rgba(22,25,28,.35) 40%, rgba(22,25,28,.9) 100%)" phoneScrim="rgba(0,0,0,.42)" labelPos="under-header" />
        <div className="mx-auto max-w-7xl px-5 pb-40 pt-40 md:px-8 md:pb-56 md:pt-52" data-reveal>
          <h1 className="display max-w-5xl text-6xl leading-[0.92] md:text-[7.5rem]">
            {m.headline ?? `A roof you don't have to worry about${m.city ? ` in ${m.city}` : ""}.`}
          </h1>
          <div className="cta-row mt-10 flex flex-wrap items-center gap-5">
            <CallButton m={m} />
          </div>
          <TrustStrip m={m} tone="dark" className="mt-8" />
        </div>
        {/* gable peak where the hero meets the page */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-16 bg-white md:h-28" style={{ clipPath: "polygon(0 100%, 50% 0, 100% 100%)" }} />
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 pt-6 md:px-8 md:pb-28">
        <p className="mx-auto max-w-2xl text-center text-xl leading-relaxed text-[var(--c-muted)]" data-reveal="fade">
          {m.subheadline ?? `${m.name} handles roof inspections, repairs and full replacements, including help after storms.`}
        </p>
      </section>

      {shows(m, "feature") && (
        <section className="bg-[var(--c-surface)]" aria-labelledby="inspect-title">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-[1.2fr_1fr] md:px-8 md:py-28">
            <div className="rounded-[10px] bg-white p-6 md:p-10" data-reveal="scale">
              <RoofDiagram />
            </div>
            <div>
              <SectionTitle id="inspect-title" title="What an inspection covers" intro="Most roof problems start small. A close look tells you what needs attention now and what can wait." />
              <dl className="mt-8 grid gap-5 sm:grid-cols-2">
                {CHECKS.map((c) => (
                  <div key={c.label} className="border-l-4 border-[#F2600C] pl-4">
                    <dt className="font-bold">{c.label}</dt>
                    <dd className="text-[var(--c-muted)]">{c.body}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      )}

      <section id="services" className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="services-title">
        <SectionTitle id="services-title" title="Roofing services" />
        <ul className="mt-12 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {m.services.map((s, i) => {
            const photo = tilePhotos[i];
            return (
              <li key={s.title} data-reveal style={{ "--d": `${(i % 3) * 110}ms` } as CSSProperties} className={`relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-[10px] p-7 ${photo ? "text-white" : "bg-[var(--c-dark)] text-white"}`}>
                {photo && <Img photo={photo} fill className="-z-10" overlay="linear-gradient(180deg, rgba(22,25,28,.1), rgba(22,25,28,.88))" labelPos="tl" />}
                <p className="display text-3xl leading-none">
                  <ServiceName s={s} stretch />
                </p>
                <p className="mt-3 text-white/80">{s.description}</p>
              </li>
            );
          })}
        </ul>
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

      <Reviews m={m} title="Homeowner reviews" />
      <Areas m={m} />
      <Contact m={m} cta="Get an inspection" title="Get an inspection" intro="Tell us about your roof and we'll set up a time to take a look." />
      <Faq m={m} title="Roofing questions" />
      <Footer m={m} />
    </Shell>
  );
}
