import type { CSSProperties } from "react";
import type { Site } from "@/lib/types";
import { sans } from "./fonts";
import { buildModel, shows } from "./shared/model";
import { HeroQuote } from "./styles/layouts";
import {
  About,
  Areas,
  CallButton,
  Contact,
  FactsBar,
  Faq,
  Footer,
  Header,
  Img,
  Reviews,
  SectionTitle,
  ServiceName,
  Shell,
  Steps,
  TrustStrip,
  VISIT_STEPS,
  type Theme,
} from "./kit";

// "Comfort": heating and cooling, told with a cool-to-warm spectrum. The hero carries a
// thermostat-style control, and services are split into a cool side and a warm side.
export const theme: Theme = {
  display: sans("Plus Jakarta Sans"),
  body: sans("Plus Jakarta Sans"),
  colors: {
    bg: "#FFFFFF",
    surface: "#F3F6FA",
    ink: "#0D1B2A",
    muted: "#55616E",
    line: "#E3E8EF",
    primary: "#FF6B35",
    onPrimary: "#FFFFFF",
    accent: "#2E86DE",
    dark: "#0D1B2A",
    onDark: "#FFFFFF",
  },
  radius: "22px",
};

const COOL = "#2E86DE";
const WARM = "#FF6B35";
const COOLING = /\b(ac|a\/c|cool|cooling|air|indoor|thermostats?)\b/i;

function ComfortDial() {
  return (
    <div className="w-72 rounded-[22px] bg-white/85 p-5 shadow-[0_20px_50px_rgba(13,27,42,.18)] ring-1 ring-black/5 backdrop-blur-md" aria-hidden="true">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-[#55616E]">Comfort</span>
        <span className="text-4xl font-extrabold tracking-tight">72°</span>
      </div>
      <div className="relative mt-4 h-3 rounded-full" style={{ background: `linear-gradient(90deg, ${COOL}, #A9D2F5 45%, #FFD2BF 55%, ${WARM})` }}>
        <span className="dial-knob absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-[#0D1B2A] shadow" />
      </div>
      <div className="mt-2 flex justify-between text-xs font-semibold">
        <span style={{ color: COOL }}>Cooling</span>
        <span style={{ color: WARM }}>Heating</span>
      </div>
    </div>
  );
}

export default function HvacTemplate({ site }: { site: Site }) {
  const m = buildModel(site);
  const cooling = m.services.filter((s) => COOLING.test(s.title));
  const heating = m.services.filter((s) => !COOLING.test(s.title));

  return (
    <Shell theme={theme} site={site} m={m}>
      <Header m={m} cta="Book service" />

      <section id="top" className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.05fr_1fr] md:px-8 md:pb-24 md:pt-16">
        <div data-reveal>
          <h1 className="display mt-6 text-5xl leading-[0.98] md:text-7xl">{m.headline ?? `Heating and cooling for ${m.city ?? "your"} homes.`}</h1>
          <div
            className="draw-x mt-6 h-1.5 w-40 rounded-full"
            style={{ background: `linear-gradient(90deg, ${COOL}, ${WARM})`, "--d": "300ms" } as CSSProperties}
            aria-hidden="true"
          />
          <p className="mt-6 max-w-lg text-xl leading-relaxed text-[var(--c-muted)]">
            {m.subheadline ?? `${m.name} keeps your home comfortable all year, from summer AC repairs to winter furnace calls.`}
          </p>
          <div className="cta-row mt-9 flex flex-wrap items-center gap-4">
            <CallButton m={m} />
          </div>
          <TrustStrip m={m} className="mt-8" />
        </div>
        <div className="relative" data-reveal="scale" style={{ "--d": "120ms" } as CSSProperties}>
          <Img photo={m.hero} eager className="aspect-[4/5] rounded-[28px] md:aspect-[6/5]" labelPos="tl" />
          <div className="float-med absolute -left-2 top-14 md:-left-10 md:top-16">
            <ComfortDial />
          </div>
          <HeroQuote m={m} title="Book a visit" className="relative z-10 mx-3 -mt-20 md:mx-8 md:-mt-24" />
        </div>
      </section>

      <FactsBar m={m} />

      <section id="services" className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="services-title">
        <SectionTitle
          id="services-title"
          title="Cooling, heating and everything in between"
          intro="Repairs, new systems and regular maintenance for your home."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {[
            { label: "Cooling", items: cooling, color: COOL, tint: "#EAF3FC" },
            { label: cooling.length ? "Heating & year-round" : "Services", items: heating, color: WARM, tint: "#FFF1EA" },
          ]
            .filter((col) => col.items.length > 0)
            .map((col) => (
              <div key={col.label} className="rounded-[22px] p-7 md:p-9" style={{ background: col.tint }} data-reveal>
                <h3 className="flex items-center gap-3 text-2xl font-extrabold">
                  <span className="h-3 w-3 rounded-full" style={{ background: col.color }} aria-hidden="true" />
                  {col.label}
                </h3>
                <ul className="mt-6 divide-y divide-black/10">
                  {col.items.map((s) => (
                    <li key={s.title} className="relative py-5">
                      <p className="text-lg font-bold">
                        <ServiceName s={s} stretch />
                      </p>
                      <p className="mt-1 text-[var(--c-muted)]">{s.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      </section>

      {shows(m, "steps") && (
        <section className="bg-[var(--c-surface)]">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:px-8 md:py-28">
            <div data-reveal="scale">
              <Img photo={m.gallery[0]} className="aspect-[4/3] rounded-[22px]" />
            </div>
            <div>
              <SectionTitle title="Getting help is simple" />
              <div className="mt-10">
                <Steps steps={m.steps ?? VISIT_STEPS} stacked />
              </div>
            </div>
          </div>
        </section>
      )}

      <About m={m} />

      <Reviews m={m} title="What neighbors say" />
      <Areas m={m} />
      <Contact m={m} cta="Book service" title="Book a visit" intro="Tell us what's going on with your heating or cooling and we'll find a time to come out." />
      <Faq m={m} />
      <Footer m={m} />
    </Shell>
  );
}
