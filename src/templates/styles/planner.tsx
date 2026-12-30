import { About, Areas, CallButton, Contact, Faq, Footer, Header, Img, Reviews, SectionTitle, Shell, Steps, TrustStrip, VISIT_STEPS } from "../kit";
import { buildModel, shows } from "../shared/model";
import { RequestBuilder } from "../shared/RequestBuilder";
import { d, headline, type LayoutProps, ServiceTitle, sub } from "./layouts";

// Planner: the hero's right side is an interactive request card instead of a photo, the way
// many of 2026's best service sites work. Visitors tap what they need and how soon, then
// leave a name and number. Photos follow in a band with fact chips, services sit in a
// mixed-size grid, and the process lives in one large rounded dark panel.

const URGENT_ASK = { label: "How soon?", options: ["Today", "This week", "Just planning"] };
const PROJECT_ASK = { label: "When are you hoping to start?", options: ["As soon as possible", "In 1 to 3 months", "Just getting ideas"] };

/** A small white chip over a photo. Only facts we have, never a description of the photo. */
function FactChip({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`absolute rounded-full bg-white/92 px-3.5 py-2 text-sm font-semibold text-[var(--c-ink)] shadow-[0_6px_20px_rgba(0,0,0,.15)] backdrop-blur ${className}`}
    >
      {children}
    </span>
  );
}

export function PlannerLayout({ site, theme, copy }: LayoutProps) {
  const m = buildModel(site);
  const needs = copy.needs ?? m.services.slice(0, 5).map((s) => s.title);
  const ask = copy.ask ?? (copy.urgent ? URGENT_ASK : PROJECT_ASK);
  const [lead, ...rest] = m.services;
  const big = `rounded-[calc(var(--radius)+6px)]`;
  const rating = m.rating && m.reviewCount ? `★ ${m.rating.toFixed(1)} on Google` : undefined;

  return (
    <Shell theme={theme} site={site} m={m}>
      <Header m={m} cta={copy.cta} />

      <section id="top">
        <div className="mx-auto grid max-w-7xl items-start gap-10 px-5 pb-14 pt-8 md:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:pb-20 lg:pt-14">
          <div data-reveal className="lg:pt-8">
            <p className="inline-flex items-center gap-2 rounded-full bg-[var(--c-surface)] px-3.5 py-1.5 text-[15px] font-semibold">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--c-accent)]" />
              {m.industryLabel}
              {m.cityLine ? ` in ${m.cityLine}` : ""}
            </p>
            <h1 className="display mt-6 break-words text-5xl leading-[1.02] md:text-[4.25rem]">{headline(m, copy)}</h1>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-[var(--c-muted)]">{sub(m, copy)}</p>
            <div className="cta-row mt-9 flex flex-wrap items-center gap-4">
              <CallButton m={m} />
            </div>
            <TrustStrip m={m} className="mt-8" />
          </div>
          <div data-reveal style={d(120)}>
            <RequestBuilder
              title={copy.contactTitle}
              businessName={m.name}
              phone={m.phone}
              isPreview={m.isPreview}
              needs={needs}
              ask={ask}
              submitLabel={copy.cta}
              budgets={m.budgets}
            />
          </div>
        </div>
      </section>

      <section aria-label="Photos" className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid gap-4 md:grid-cols-[1.6fr_1fr]">
          <div className="relative md:h-full" data-reveal="scale">
            <Img photo={m.hero} className={`aspect-[16/10] md:aspect-auto md:h-full ${big}`} labelPos="tl" sizes="(min-width: 768px) 60vw, 100vw" />
            {m.cityLine && <FactChip className="bottom-4 left-4">Serving {m.cityLine}</FactChip>}
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-1">
            <div className="relative" data-reveal="scale" style={d(90)}>
              <Img photo={m.gallery[0]} className={`aspect-square md:aspect-[16/10] ${big}`} sizes="(min-width: 768px) 35vw, 50vw" />
              {rating && <FactChip className="bottom-3 left-3">{rating}</FactChip>}
            </div>
            <div className="relative" data-reveal="scale" style={d(180)}>
              <Img photo={m.gallery[1]} className={`aspect-square md:aspect-[16/10] ${big}`} sizes="(min-width: 768px) 35vw, 50vw" />
              {(m.openDays ?? m.trustFacts[0]) && <FactChip className="bottom-3 left-3">{m.openDays ?? m.trustFacts[0]}</FactChip>}
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="services-title">
        <SectionTitle id="services-title" title={copy.servicesTitle} intro={copy.servicesIntro} />
        <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {lead && (
            <li className={`relative min-h-[340px] overflow-hidden text-white md:col-span-2 ${big}`} data-reveal>
              <Img
                photo={m.gallery[2] ?? m.hero}
                fill
                labelPos="tl"
                sizes="(min-width: 1024px) 66vw, 100vw"
                overlay="linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,.72) 100%)"
              />
              <div className="absolute inset-x-0 bottom-0 p-7 md:p-9">
                <p className="display text-3xl leading-tight md:text-4xl">
                  <ServiceTitle s={lead} />
                </p>
                <p className="mt-2 max-w-lg text-[17px] leading-relaxed text-white/85">{lead.description}</p>
              </div>
            </li>
          )}
          {rest.map((s, i) => (
            <li key={s.slug} className={`bg-[var(--c-surface)] p-7 ${big}`} data-reveal style={d((i % 3) * 80)}>
              <p className="display text-2xl leading-tight">
                <ServiceTitle s={s} />
              </p>
              <p className="mt-2 text-[17px] leading-relaxed text-[var(--c-muted)]">{s.description}</p>
            </li>
          ))}
        </ul>
      </section>

      {((copy.signature && shows(m, "feature")) || shows(m, "steps")) && (
      <section className="px-3 md:px-5" aria-labelledby={shows(m, "steps") ? "how-title" : undefined}>
        <div className="overflow-hidden rounded-[calc(var(--radius)*2+8px)] bg-[var(--c-dark)] text-[var(--c-on-dark)]">
          {copy.signature && shows(m, "feature") && (
            <div className={`mx-auto max-w-7xl px-5 pt-20 md:px-8 md:pt-28 ${shows(m, "steps") ? "" : "pb-20 md:pb-28"}`}>
              <copy.signature m={m} onDark />
            </div>
          )}
          {shows(m, "steps") && (
          <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
            <h2 id="how-title" className="display text-4xl leading-[1.02] md:text-6xl" data-reveal>
              How it works
            </h2>
            <div className="mt-12">
              <Steps steps={m.steps ?? copy.steps ?? VISIT_STEPS} onDark />
            </div>
          </div>
          )}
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
