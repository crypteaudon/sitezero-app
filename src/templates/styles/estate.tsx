import { Areas, Contact, Faq, Footer, Header, Img, Reviews, Shell, Steps, TrustStrip, VISIT_STEPS } from "../kit";
import { buildModel, shows, type SiteModel } from "../shared/model";
import { d, headline, type LayoutProps, Signature, sub } from "./layouts";

// Estate: quiet luxury for big-ticket work (landscaping, remodeling, decks, flooring).
// A light serif set large, lots of white space, thin rules and outlined buttons. The
// photography carries the page; the type stays out of its way.

function OutlineButton({ href, children, onDark = false }: { href: string; children: React.ReactNode; onDark?: boolean }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center gap-3 border px-7 py-4 text-[16px] font-medium transition-colors ${
        onDark ? "border-white/70 text-white hover:bg-white hover:text-[var(--c-ink)]" : "border-[var(--c-ink)] hover:bg-[var(--c-ink)] hover:text-[var(--c-bg)]"
      }`}
    >
      {children}
    </a>
  );
}

const photos = (m: SiteModel, n: number) => {
  const pool = [m.gallery[0], m.gallery[1], m.gallery[2], m.hero].filter((p): p is NonNullable<typeof p> => Boolean(p));
  return Array.from({ length: n }, (_, i) => pool[i % pool.length]);
};

export function EstateLayout({ site, theme, copy }: LayoutProps) {
  const m = buildModel(site);
  // Photo tiles for the first three services only, so photos never repeat; the rest are listed.
  const featured = m.services.slice(0, 3);
  const rest = m.services.slice(3);
  const tilePhotos = photos(m, featured.length);

  return (
    <Shell theme={theme} site={site} m={m}>
      <section id="top" className="relative isolate flex min-h-[640px] items-end overflow-hidden text-white md:min-h-[92svh]">
        <Header m={m} tone="overlay" cta={copy.cta} />
        <Img
          photo={m.hero}
          eager
          fill
          className="-z-10"
          overlay="linear-gradient(90deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.32) 55%, rgba(0,0,0,.08) 100%), linear-gradient(180deg, rgba(0,0,0,.4) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,.5) 100%)" phoneScrim="rgba(0,0,0,.42)"
          labelPos="under-header"
        />
        <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-40 md:px-8 md:pb-24" data-reveal>
          <h1 className="display max-w-4xl break-words text-[clamp(2.75rem,6.4vw,6rem)] leading-[1.02] [text-shadow:0_2px_24px_rgba(0,0,0,.35)]" style={{ fontWeight: 600 }}>{headline(m, copy)}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85 md:text-xl">{sub(m, copy)}</p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <OutlineButton href="#request" onDark>
              {copy.cta}
            </OutlineButton>
            {m.phone && (
              <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className="text-lg underline decoration-white/40 underline-offset-[6px] hover:decoration-white">
                {m.phone}
              </a>
            )}
          </div>
          <TrustStrip m={m} tone="dark" className="mt-12" />
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-24 text-center md:px-8 md:py-36" data-reveal>
        <p className="text-[15px] text-[var(--c-muted)]">
          {m.industryLabel}
          {m.cityLine ? ` · ${m.cityLine}` : ""}
        </p>
        <p className="display mt-6 text-3xl leading-[1.25] md:text-[2.75rem]">{m.about ?? copy.servicesIntro}</p>
      </section>

      <section id="services" className="mx-auto max-w-7xl px-5 pb-24 md:px-8 md:pb-32" aria-labelledby="services-title">
        <h2 id="services-title" className="display border-b border-[var(--c-line)] pb-6 text-4xl md:text-5xl">
          {copy.servicesTitle}
        </h2>
        <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((s, i) => (
            <li key={s.slug} data-reveal style={d(i * 110)}>
              <Img photo={tilePhotos[i]} className="aspect-[4/5]" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
              <div className="mt-5">
                <h3 className="display text-[1.75rem] leading-tight">
                  {s.href ? (
                    <a href={s.href} className="hover:underline hover:underline-offset-4">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                </h3>
              </div>
              <p className="mt-2 text-[16px] leading-relaxed text-[var(--c-muted)]">{s.description}</p>
            </li>
          ))}
        </ul>
        {rest.length > 0 && (
          <ul className="mt-16 grid gap-x-8 border-t border-[var(--c-line)] sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((s) => (
              <li key={s.slug} className="border-b border-[var(--c-line)] py-6">
                <h3 className="display text-2xl leading-tight">
                  {s.href ? (
                    <a href={s.href} className="hover:underline hover:underline-offset-4">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                </h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-[var(--c-muted)]">{s.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Signature m={m} copy={copy} className="bg-[var(--c-surface)]" />

      {shows(m, "steps") && (
        <section className="mx-auto grid max-w-7xl gap-16 px-5 py-24 md:px-8 md:py-32 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="display text-4xl md:text-5xl">How we work</h2>
            <div className="mt-12">
              <Steps steps={m.steps ?? copy.steps ?? VISIT_STEPS} stacked />
            </div>
            <div className="mt-12">
              <OutlineButton href="#request">
                {copy.cta}
              </OutlineButton>
            </div>
          </div>
          <Img photo={m.gallery[1] ?? m.hero} className="aspect-[4/5] lg:aspect-auto lg:min-h-[560px]" />
        </section>
      )}

      {/* The about text already opens the page, so no separate About section here */}
      <Reviews m={m} title="In their words" />
      <Areas m={m} />
      <Contact m={m} title={copy.contactTitle} intro={copy.contactIntro} cta={copy.cta} />
      <Faq m={m} title={copy.faqTitle} />
      <Footer m={m} />
    </Shell>
  );
}
