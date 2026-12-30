import { Areas, About, CallButton, Contact, Faq, Footer, Header, Img, Reviews, SectionTitle, Shell, Steps, TrustStrip, VISIT_STEPS } from "../kit";
import { buildModel, shows } from "../shared/model";
import { d, headline, HeroQuote, type LayoutProps, SecondaryCta, ServiceTitle, Signature, sub } from "./layouts";
import { SHAPES } from "./shapes";

// Craft: a tinted, hand-made feel. The hero photo is cut into a shape from the trade
// (a house gable, a water drop, fence pickets) with the same shape offset behind it in the
// accent color. That shape is the one bold move; everything around it stays quiet.

export function CraftLayout({ site, theme, copy }: LayoutProps) {
  const m = buildModel(site);
  const shape = SHAPES[site.industry];
  const clipId = `craft-${site.industry}`;

  return (
    <Shell theme={theme} site={site} m={m}>
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={shape.path} />
          </clipPath>
        </defs>
      </svg>
      <Header m={m} cta={copy.cta} />

      <section id="top" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 md:px-8 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:pb-28 lg:pt-16">
        <div data-reveal>
          <p className="text-[17px] font-semibold text-[var(--c-primary-ink)]">
            {m.industryLabel}
            {m.cityLine ? ` in ${m.cityLine}` : ""}
          </p>
          <h1 className="display mt-4 break-words text-5xl leading-[1] md:text-[4.5rem]">{headline(m, copy)}</h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-[var(--c-muted)]">{sub(m, copy)}</p>
          <div className="cta-row mt-9 flex flex-wrap items-center gap-4">
            <CallButton m={m} />
            {!copy.urgent && <SecondaryCta label={copy.cta} />}
          </div>
          <TrustStrip m={m} className="mt-8" />
        </div>

        <div className="relative mx-auto w-full max-w-[560px]" data-reveal="scale" style={d(120)}>
          <div className="relative" style={{ aspectRatio: String(shape.aspect) }}>
            <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true" className="offset-in absolute inset-0 h-full w-full translate-x-3 translate-y-3 md:translate-x-5 md:translate-y-5">
              <path d={shape.path} fill="var(--c-accent)" />
            </svg>
            <div className="absolute inset-0" style={{ clipPath: `url(#${clipId})` }}>
              {/* Labeled below instead, so the shape can't clip the label */}
              <Img photo={m.hero} eager fill labelPos="none" />
            </div>
          </div>
          {m.hero.stock && <p className="mt-3 text-right text-[12px] font-medium text-[var(--c-muted)] md:mt-6">Sample photo</p>}
          {copy.urgent && <HeroQuote m={m} copy={copy} className="relative mx-3 -mt-16 md:mx-8 md:-mt-24" />}
        </div>
      </section>

      <section id="services" className="bg-[var(--c-dark)] text-white" aria-labelledby="services-title">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <SectionTitle id="services-title" title={copy.servicesTitle} intro={copy.servicesIntro} onDark />
          <ul className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {m.services.map((s, i) => (
              <li key={s.slug} className="grid grid-cols-[34px_1fr] gap-4" data-reveal style={d(i * 80)}>
                <svg viewBox="0 0 1 1" className="mt-1 h-[30px] w-[30px]" aria-hidden="true">
                  <path d={shape.path} fill="var(--c-accent)" />
                </svg>
                <div>
                  <p className="display text-2xl leading-tight">
                    <ServiceTitle s={s} />
                  </p>
                  <p className="mt-2 text-[17px] leading-relaxed text-white/70">{s.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Signature m={m} copy={copy} />

      {shows(m, "steps") && (
        <section className="bg-[var(--c-surface)]">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <SectionTitle title="How it works" />
              <div className="mt-10">
                <Steps steps={m.steps ?? copy.steps ?? VISIT_STEPS} stacked />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Img photo={m.gallery[0]} className="aspect-[3/4] rounded-[var(--radius)]" sizes="(min-width: 768px) 25vw, 50vw" />
              <Img photo={m.gallery[1]} className="mt-10 aspect-[3/4] rounded-[var(--radius)]" sizes="(min-width: 768px) 25vw, 50vw" />
            </div>
          </div>
        </section>
      )}

      <About m={m} />
      <Reviews m={m} />
      <Areas m={m} />
      <Contact m={m} title={copy.contactTitle} intro={copy.contactIntro} cta={copy.cta} />
      <Faq m={m} title={copy.faqTitle} />
      <Footer m={m} />
    </Shell>
  );
}
