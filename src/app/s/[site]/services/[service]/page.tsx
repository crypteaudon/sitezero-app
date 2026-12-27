import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DEMO_SITES } from "@/lib/demo-data";
import { hasServicePages, isIndexable } from "@/lib/features";
import { resolveSite } from "@/lib/sites";
import { APP_ORIGIN } from "@/lib/urls";
import { siteTheme } from "@/templates";
import { CallButton, Contact, Faq, Footer, Header, Img, RatingBadge, Reviews, SectionTitle, Shell, Steps, VISIT_STEPS } from "@/templates/kit";
import { buildModel, type SiteModel } from "@/templates/shared/model";
import { ExpiredNotice, isExpired, JsonLd } from "@/templates/shared/SiteChrome";
import { TRADE_STYLES } from "@/templates/styles/trades";

// One page per service, on plans that include service pages (and on previews). The body is
// written for the business when the preview is made; until then the page shows the short
// description and stays out of search results so thin pages are never indexed.

export function generateStaticParams() {
  const demo = DEMO_SITES[0];
  return [{ site: demo.slug, service: buildModel(demo).services[0].slug }];
}

async function load(params: PageProps<"/s/[site]/services/[service]">["params"]) {
  const { site: key, service } = await params;
  const site = await resolveSite(key);
  if (!site || site.status === "cancelled" || !hasServicePages(site)) return null;
  const m = buildModel(site);
  const s = m.services.find((x) => x.slug === service);
  return s ? { site, m, s, body: site.content.servicePages?.[s.slug] } : null;
}

export async function generateMetadata({ params }: PageProps<"/s/[site]/services/[service]">): Promise<Metadata> {
  const found = await load(params);
  if (!found) return { title: "Page not found" };
  const { site, m, s, body } = found;
  const title = `${s.title}${m.city ? ` in ${m.city}${m.region ? `, ${m.region}` : ""}` : ""} | ${m.name}`;
  const description = (body?.intro ?? s.description).slice(0, 155);
  const image = m.hero.src.startsWith("http") ? m.hero.src : `${APP_ORIGIN}${m.hero.src}`;
  return {
    title,
    description,
    alternates: { canonical: s.href },
    openGraph: { type: "website", url: s.href, siteName: m.name, title, description, images: [{ url: image, alt: m.hero.alt }] },
    // The business's own icon, not SiteZero's.
    icons: { icon: `${APP_ORIGIN}/api/site-icon/${encodeURIComponent(site.slug)}`, apple: `${APP_ORIGIN}/api/site-icon/${encodeURIComponent(site.slug)}` },
    robots: isIndexable(site) && body ? undefined : { index: false, follow: true },
  };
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

async function ServicePage({ params }: { params: PageProps<"/s/[site]/services/[service]">["params"] }) {
  const found = await load(params);
  if (!found) notFound();
  const { site, m, s, body } = found;
  if (site.status === "preview" && site.source !== "demo") {
    await connection();
    if (isExpired(site)) return <ExpiredNotice site={site} name={m.name} />;
  }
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
            <div key={sec.heading} className={i ? "mt-12" : ""} data-reveal>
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
              <Steps steps={copy.steps ?? VISIT_STEPS} />
            </div>
          </div>
        </section>
      )}

      <Reviews m={m} />
      <Contact m={m} title={copy.contactTitle} intro={`Tell us what you need with ${s.title.toLowerCase()} and we'll get back to you.`} />
      <Faq m={{ ...m, faqs }} title={`${s.title}: common questions`} />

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

export default function Page(props: PageProps<"/s/[site]/services/[service]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <ServicePage params={props.params} />
    </Suspense>
  );
}
