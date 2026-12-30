import type { Site } from "@/lib/types";
import { siteTheme } from "./index";
import { CallButton, Contact, Faq, Footer, Header, Img, RatingBadge, Reviews, SectionTitle, Shell, Steps, VISIT_STEPS } from "./kit";
import { buildModel, type SiteModel } from "./shared/model";
import { JsonLd } from "./shared/SiteChrome";
import { TRADE_STYLES } from "./styles/trades";

/** A service's model and page body, or null when the site has no such service. */
export function findService(site: Site, slug: string) {
  const m = buildModel(site);
  const s = m.services.find((x) => x.slug === slug);
  return s ? { m, s, body: site.content.servicePages?.[s.slug] } : null;
}

function ServiceJsonLd({ m, s, faqs }: { m: SiteModel; s: SiteModel["services"][number]; faqs: { q: string; a: string }[] }) {
  return (
    <JsonLd
      data={[
        {
          "@context": "https://schema.org",
          "@type": "Service",
          name: s.title,
          description: s.description,
          url: s.href,
          serviceType: s.title,
          provider: { "@type": "LocalBusiness", "@id": `${m.url}#business`, name: m.name, url: m.url, telephone: m.phone },
          areaServed: m.areas.map((name) => ({ "@type": "City", name })),
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: m.name, item: m.url },
            { "@type": "ListItem", position: 2, name: s.title, item: s.href },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        },
      ]}
    />
  );
}

/**
 * One service's page. Used by the live site (/s/[site]/services/[service]) and the dashboard's
 * live preview, so both always look the same.
 */
export function ServicePageView({ site, slug }: { site: Site; slug: string }) {
  const found = findService(site, slug);
  if (!found) return null;
  const { m, s, body } = found;
  const copy = TRADE_STYLES[site.industry].copy;
  const faqs = body?.faqs.length ? body.faqs : m.faqs;
  const others = m.services.filter((x) => x.slug !== s.slug);

  return (
    <Shell theme={siteTheme(site)} site={site} m={m} businessJsonLd={false}>
      <ServiceJsonLd m={m} s={s} faqs={faqs} />
      <Header m={m} cta={copy.cta} subpage />
      <section id="top" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-10 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:pt-14">
        <div data-reveal>
          <nav aria-label="Breadcrumb" className="text-[15px] text-[var(--c-muted)]">
            <a href={m.url} className="hover:underline">{m.name}</a>
            <span aria-hidden="true"> / </span>
            <span>{s.title}</span>
          </nav>
          <h1 className="display mt-5 break-words text-5xl leading-[0.98] md:text-7xl">
            {s.title}
            {m.city ? ` in ${m.city}` : ""}
          </h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-[var(--c-muted)]">{body?.intro ?? s.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <CallButton m={m} />
            <RatingBadge m={m} />
          </div>
        </div>
        <Img photo={m.gallery[0] ?? m.hero} eager className="aspect-[4/3] rounded-[calc(var(--radius)*1.4)]" />
      </section>

      {body ? (
        <section className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
          {body.sections.map((sec, i) => (
            <div key={i} className={i ? "mt-12" : ""} data-reveal>
              <h2 className="display text-3xl leading-tight md:text-4xl">{sec.heading}</h2>
              {sec.body.split(/\n{2,}/).map((para, j) => (
                <p key={j} className="mt-4 text-lg leading-relaxed md:text-xl md:leading-relaxed">{para}</p>
              ))}
            </div>
          ))}
        </section>
      ) : (
        <section className="bg-[var(--c-surface)]">
          <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
            <SectionTitle title="How it works" />
            <div className="mt-10">
              <Steps steps={m.steps ?? copy.steps ?? VISIT_STEPS} />
            </div>
          </div>
        </section>
      )}

      <Reviews m={m} />
      <Contact m={m} title={copy.contactTitle} cta={copy.cta} intro={`Tell us what you need with ${s.title.toLowerCase()} and we'll get back to you.`} />
      <Faq m={{ ...m, faqs, hidden: m.hidden.filter((k) => k !== "faq") }} title={`${s.title}: common questions`} />

      {others.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-20 md:px-8" aria-labelledby="more-title">
          <h2 id="more-title" className="display text-3xl">More services</h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {others.map((o) => (
              <li key={o.slug}>
                <a href={o.href} className="inline-block rounded-full bg-[var(--c-surface)] px-5 py-2.5 text-[16px] font-semibold hover:bg-[var(--c-line)]">
                  {o.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Footer m={m} />
    </Shell>
  );
}
