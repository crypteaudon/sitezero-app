import type { CSSProperties } from "react";
import type { Site } from "@/lib/types";
import { sans } from "./fonts";
import { buildModel, shows } from "./shared/model";
import { HeroQuote } from "./styles/layouts";
import { About, Areas, CallButton, Contact, Faq, Footer, Header, Img, Reviews, SectionTitle, ServiceName, Shell, Steps, TrustStrip, VISIT_STEPS, type Theme } from "./kit";

// "Panel": services sit in a breaker panel, each one a labeled circuit with its switch on.
// Safety yellow is used only where it means "act here".
export const theme: Theme = {
  display: sans("Sora"),
  body: sans("Sora"),
  colors: {
    bg: "#FAFAF7",
    surface: "#F0F0EA",
    ink: "#121212",
    muted: "#5E5E58",
    line: "#E3E3DC",
    primary: "#FFD60A",
    onPrimary: "#121212",
    accent: "#E8B800",
    dark: "#121212",
    onDark: "#FFFFFF",
  },
  radius: "16px",
};

function Circuit({ n, s }: { n: number; s: { title: string; description: string; href?: string } }) {
  return (
    <li className="relative flex gap-4 rounded-[12px] bg-white p-5 shadow-[inset_0_0_0_1px_#E3E3DC]" style={{ "--d": `${200 + n * 160}ms` } as CSSProperties}>
      <div className="flex shrink-0 flex-col items-center gap-2">
        {/* breaker switch, on */}
        <span aria-hidden="true" className="flex h-14 w-8 flex-col justify-start rounded-[8px] bg-[#121212] p-1">
          <span className="breaker-knob h-6 w-6 rounded-[6px] bg-[#FFD60A]" />
        </span>
        <span className="text-xs font-semibold tabular-nums text-[#5E5E58]">{String(n).padStart(2, "0")}</span>
      </div>
      <div>
        <p className="text-lg font-bold">
          <ServiceName s={s} stretch />
        </p>
        <p className="mt-1 text-[15px] leading-relaxed text-[#5E5E58]">{s.description}</p>
      </div>
    </li>
  );
}

export default function ElectricalTemplate({ site }: { site: Site }) {
  const m = buildModel(site);

  return (
    <Shell theme={theme} site={site} m={m}>
      <Header m={m} cta="Book an electrician" />

      <section id="top" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-10 md:grid-cols-[1.1fr_1fr] md:px-8 md:pb-24 md:pt-16">
        <div data-reveal>
          <h1 className="display mt-6 text-5xl leading-[0.98] md:text-[5.25rem]">
            {m.headline ?? `Electrical repairs and upgrades${m.city ? ` in ${m.city}` : ""}.`}
          </h1>
          <p className="mt-6 max-w-lg text-xl leading-relaxed text-[var(--c-muted)]">
            {m.subheadline ?? `From a dead outlet to a panel upgrade or EV charger, ${m.name} can help.`}
          </p>
          <div className="cta-row mt-9 flex flex-wrap items-center gap-4">
            <CallButton m={m} />
          </div>
          <TrustStrip m={m} className="mt-8" />
        </div>
        <div className="relative" data-reveal="scale" style={{ "--d": "120ms" } as CSSProperties}>
          <div className="relative">
            <div aria-hidden="true" className="offset-in absolute -bottom-4 -right-4 h-full w-full rounded-[20px] bg-[#FFD60A] md:-bottom-6 md:-right-6" />
            <Img photo={m.hero} eager className="aspect-[4/5] rounded-[20px] md:aspect-[6/5]" labelPos="tl" />
          </div>
          <HeroQuote m={m} title="Schedule service" className="relative z-10 mx-3 -mt-20 md:mx-8 md:-mt-24" />
        </div>
      </section>

      <section id="services" className="bg-[var(--c-dark)] text-white" aria-labelledby="services-title">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <SectionTitle id="services-title" title="What we work on" intro="Repairs, upgrades and new installs for your home." onDark />
          {/* the panel */}
          <div data-reveal className="mt-12 rounded-[24px] bg-gradient-to-b from-[#D9DAD4] to-[#C3C4BD] p-3 shadow-[inset_0_2px_0_rgba(255,255,255,.7)] md:p-5">
            <ol className="grid gap-3 text-[#121212] md:grid-cols-2">
              {m.services.map((s, i) => (
                <Circuit key={s.title} n={i + 1} s={s} />
              ))}
            </ol>
          </div>
        </div>
      </section>

      {shows(m, "steps") && (
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:px-8 md:py-28">
          <div className="grid grid-cols-2 gap-4" data-reveal="scale">
            <Img photo={m.gallery[0]} className="aspect-[3/4] rounded-[16px]" sizes="(min-width: 768px) 25vw, 50vw" />
            <Img photo={m.gallery[1]} className="mt-10 aspect-[3/4] rounded-[16px]" sizes="(min-width: 768px) 25vw, 50vw" />
          </div>
          <div>
            <SectionTitle title="How it works" />
            <div className="mt-10">
              <Steps steps={m.steps ?? VISIT_STEPS} stacked />
            </div>
          </div>
        </section>
      )}

      <About m={m} />

      <Reviews m={m} title="Reviews" />
      <Areas m={m} />
      <Contact m={m} cta="Book an electrician" title="Schedule an electrician" intro="Describe the problem and we'll get back to you with next steps." />
      <Faq m={m} title="Questions" />
      <Footer m={m} />
    </Shell>
  );
}
