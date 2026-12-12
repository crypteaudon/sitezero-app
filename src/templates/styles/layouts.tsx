import type { ComponentType, CSSProperties } from "react";
import type { Site } from "@/lib/types";
import { About, Areas, CallButton, Contact, Faq, FactsBar, Footer, Header, Img, RatingBadge, Reviews, SectionTitle, Shell, Steps, VISIT_STEPS, type Theme } from "../kit";
import { buildModel, type SiteModel } from "../shared/model";
import type { SignatureProps } from "./signatures";

/** Words that change from trade to trade. */
export interface TradeCopy {
  cta: string;
  headline: (city?: string) => string;
  sub: string;
  servicesTitle: string;
  servicesIntro: string;
  contactTitle: string;
  contactIntro: string;
  faqTitle?: string;
  steps?: { title: string; body: string }[];
  signature?: ComponentType<SignatureProps>;
}

export type LayoutName = "split" | "photo" | "editorial";

export interface LayoutProps {
  site: Site;
  theme: Theme;
  copy: TradeCopy;
}

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const headline = (m: SiteModel, copy: TradeCopy) => m.headline ?? copy.headline(m.city);
const sub = (m: SiteModel, copy: TradeCopy) => m.subheadline ?? copy.sub;

function SecondaryCta({ label, onDark = false }: { label: string; onDark?: boolean }) {
  return (
    <a
      href="#contact"
      className={`inline-flex items-center rounded-[calc(var(--radius)*.6)] px-6 py-4 text-lg font-bold ${
        onDark ? "bg-white/10 text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/20" : "ring-2 ring-[var(--c-ink)] hover:bg-[var(--c-surface)]"
      }`}
    >
      {label}
    </a>
  );
}

/** A service name, linked to its own page when the plan has service pages. */
function ServiceTitle({ s }: { s: SiteModel["services"][number] }) {
  if (!s.href) return <>{s.title}</>;
  return (
    <a href={s.href} className="underline decoration-[var(--c-line)] decoration-2 underline-offset-[6px] transition-colors hover:decoration-[var(--c-primary)]">
      {s.title}
    </a>
  );
}

function Signature({ m, copy, onDark = false, className = "" }: { m: SiteModel; copy: TradeCopy; onDark?: boolean; className?: string }) {
  const Sig = copy.signature;
  if (!Sig) return null;
  return (
    <section className={className}>
      <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
        <Sig m={m} onDark={onDark} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------
// Split: bright and friendly. Headline left, a tall photo right with a color block behind it.
// ---------------------------------------------------------------------------------------
export function SplitLayout({ site, theme, copy }: LayoutProps) {
  const m = buildModel(site);
  return (
    <Shell theme={theme} site={site} m={m}>
      <Header m={m} cta={copy.cta} />
      <section id="top" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-10 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-16">
        <div data-reveal>
          <RatingBadge m={m} />
          <h1 className="display break-words hyphens-auto md:hyphens-none mt-6 text-5xl leading-[0.98] md:text-7xl">{headline(m, copy)}</h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-[var(--c-muted)]">{sub(m, copy)}</p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <CallButton m={m} />
            <SecondaryCta label={copy.cta} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-xl" data-reveal="scale" style={d(120)}>
          <div aria-hidden="true" className="offset-in absolute inset-0 translate-x-4 translate-y-4 rounded-[calc(var(--radius)*1.6)] bg-[var(--c-accent)]" />
          <Img photo={m.hero} eager className="aspect-[4/5] rounded-[calc(var(--radius)*1.6)]" />
          {m.cityLine && (
            <div className="float-slow absolute -left-4 bottom-8 rounded-[var(--radius)] bg-[var(--c-bg)] px-5 py-4 shadow-[0_18px_40px_-14px_rgba(0,0,0,.35)] md:-left-10">
              <p className="text-sm text-[var(--c-muted)]">Serving</p>
              <p className="text-lg font-bold">{m.cityLine}</p>
            </div>
          )}
        </div>
      </section>

      <FactsBar m={m} />

      <section id="services" className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="services-title">
        <SectionTitle id="services-title" title={copy.servicesTitle} intro={copy.servicesIntro} />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {m.services.map((s, i) => (
            <li key={s.title} className="rounded-[var(--radius)] bg-[var(--c-surface)] p-7" data-reveal style={d(i * 80)}>
              <span aria-hidden="true" className="block h-1.5 w-10 rounded-full bg-[var(--c-primary)]" />
              <p className="display mt-5 text-2xl"><ServiceTitle s={s} /></p>
              <p className="mt-2 text-[17px] leading-relaxed text-[var(--c-muted)]">{s.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <Signature m={m} copy={copy} className="bg-[var(--c-surface)]" />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1fr]">
        <Img photo={m.gallery[0]} className="aspect-[4/3] rounded-[calc(var(--radius)*1.4)]" />
        <div>
          <SectionTitle title="How it works" />
          <div className="mt-10">
            <Steps steps={copy.steps ?? VISIT_STEPS} stacked />
          </div>
        </div>
      </section>

      <About m={m} />
      <Reviews m={m} />
      <Areas m={m} />
      <Contact m={m} title={copy.contactTitle} intro={copy.contactIntro} />
      <Faq m={m} title={copy.faqTitle} />
      <Footer m={m} />
    </Shell>
  );
}

// ---------------------------------------------------------------------------------------
// Photo: a full-bleed photo hero, services on a dark band beside a sticky photo.
// ---------------------------------------------------------------------------------------
export function PhotoLayout({ site, theme, copy }: LayoutProps) {
  const m = buildModel(site);
  return (
    <Shell theme={theme} site={site} m={m}>
      <section id="top" className="relative isolate flex min-h-[640px] items-end overflow-hidden bg-[var(--c-dark)] text-white md:min-h-[86svh]">
        <Header m={m} tone="overlay" cta={copy.cta} />
        <Img
          photo={m.hero}
          eager
          fill
          className="-z-10"
          overlay="linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.15) 35%, rgba(0,0,0,.78) 100%)"
          labelPos="under-header"
        />
        <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-40 md:px-8 md:pb-24" data-reveal>
          <RatingBadge m={m} tone="dark" />
          <h1 className="display break-words hyphens-auto md:hyphens-none mt-6 max-w-5xl text-5xl leading-[0.95] md:text-[6rem]">{headline(m, copy)}</h1>
          <div className="mt-8 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            <p className="max-w-xl text-xl leading-relaxed text-white/85">{sub(m, copy)}</p>
            <div className="flex flex-wrap gap-4">
              <CallButton m={m} />
              <SecondaryCta label={copy.cta} onDark />
            </div>
          </div>
        </div>
      </section>

      <div className="bg-[var(--c-primary)] text-[var(--c-on-primary)]">
        <ul className="mx-auto flex max-w-7xl flex-wrap gap-x-8 gap-y-2 px-5 py-4 text-[16px] font-bold md:px-8">
          {m.services.slice(0, 5).map((s, i) => (
            <li key={s.title} data-reveal="fade" style={d(i * 90)}>{s.title}</li>
          ))}
        </ul>
      </div>

      <section id="services" className="bg-[var(--c-dark)] text-white" aria-labelledby="services-title">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1.25fr]">
          <div className="lg:sticky lg:top-10 lg:self-start">
            <SectionTitle id="services-title" title={copy.servicesTitle} intro={copy.servicesIntro} onDark />
            <Img photo={m.gallery[0]} className="mt-10 aspect-[4/3] rounded-[var(--radius)]" />
          </div>
          <ul className="border-t border-white/15">
            {m.services.map((s, i) => (
              <li key={s.title} className="grid gap-2 border-b border-white/15 py-7 md:grid-cols-[1fr_1.2fr] md:gap-8" data-reveal="fade" style={d(i * 70)}>
                <p className="display text-3xl leading-tight"><ServiceTitle s={s} /></p>
                <p className="text-[17px] leading-relaxed text-white/70">{s.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Signature m={m} copy={copy} />

      <section className="bg-[var(--c-surface)]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <SectionTitle title="How it works" />
          <div className="mt-12">
            <Steps steps={copy.steps ?? VISIT_STEPS} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-1">
        <Img photo={m.gallery[1]} className="aspect-[4/3] md:aspect-[16/9]" />
        <Img photo={m.gallery[2]} className="aspect-[4/3] md:aspect-[16/9]" />
      </div>

      <About m={m} />
      <Reviews m={m} />
      <Areas m={m} />
      <Contact m={m} title={copy.contactTitle} intro={copy.contactIntro} />
      <Faq m={m} title={copy.faqTitle} />
      <Footer m={m} />
    </Shell>
  );
}

// ---------------------------------------------------------------------------------------
// Editorial: oversized type first, a wide photo under it, services as a typeset index.
// ---------------------------------------------------------------------------------------
export function EditorialLayout({ site, theme, copy }: LayoutProps) {
  const m = buildModel(site);
  return (
    <Shell theme={theme} site={site} m={m}>
      <Header m={m} cta={copy.cta} />
      <section id="top" className="mx-auto max-w-7xl px-5 pt-12 md:px-8 md:pt-20">
        <p className="text-[17px] font-semibold text-[var(--c-muted)]" data-reveal="fade">
          {m.industryLabel}
          {m.cityLine ? ` in ${m.cityLine}` : ""}
        </p>
        <h1 className="display break-words hyphens-auto md:hyphens-none mt-5 text-[clamp(3rem,8.6vw,8.25rem)] leading-[0.92]" data-reveal>
          {headline(m, copy)}
        </h1>
        <div className="mt-10 grid gap-8 border-t border-[var(--c-line)] pt-8 md:grid-cols-[1fr_auto] md:items-center" data-reveal style={d(150)}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="max-w-lg text-xl leading-relaxed text-[var(--c-muted)]">{sub(m, copy)}</p>
            <RatingBadge m={m} />
          </div>
          <div className="flex flex-wrap gap-4">
            <CallButton m={m} />
            <SecondaryCta label={copy.cta} />
          </div>
        </div>
        <Img photo={m.hero} eager className="mt-12 aspect-[4/3] rounded-[var(--radius)] md:aspect-[21/9]" />
      </section>

      <section id="services" className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-32" aria-labelledby="services-title">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.6fr]">
          <SectionTitle id="services-title" title={copy.servicesTitle} intro={copy.servicesIntro} className="lg:sticky lg:top-28 lg:self-start" />
          <ul className="border-t-2 border-[var(--c-ink)]">
            {m.services.map((s, i) => (
              <li key={s.title} className="grid gap-2 border-b border-[var(--c-line)] py-8 md:grid-cols-[1.1fr_1fr] md:gap-10" data-reveal="fade" style={d(i * 70)}>
                <p className="display text-3xl leading-[1.05] md:text-[2.75rem]"><ServiceTitle s={s} /></p>
                <p className="self-center text-[17px] leading-relaxed text-[var(--c-muted)]">{s.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Signature m={m} copy={copy} onDark className="bg-[var(--c-dark)] text-white" />

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-[1fr_1fr]">
        <div>
          <SectionTitle title="How it works" />
          <div className="mt-10">
            <Steps steps={copy.steps ?? VISIT_STEPS} stacked />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 self-start">
          <Img photo={m.gallery[1]} className="col-span-2 aspect-[16/10] rounded-[var(--radius)]" />
          <Img photo={m.gallery[0]} className="aspect-square rounded-[var(--radius)]" />
          <Img photo={m.gallery[2]} className="aspect-square rounded-[var(--radius)]" />
        </div>
      </section>

      <About m={m} />
      <Reviews m={m} />
      <Areas m={m} />
      <Contact m={m} title={copy.contactTitle} intro={copy.contactIntro} />
      <Faq m={m} title={copy.faqTitle} />
      <Footer m={m} />
    </Shell>
  );
}

export const LAYOUTS: Record<LayoutName, ComponentType<LayoutProps>> = {
  split: SplitLayout,
  photo: PhotoLayout,
  editorial: EditorialLayout,
};
