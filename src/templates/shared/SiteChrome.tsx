import type { ReactNode } from "react";
import type { Site } from "@/lib/types";
import { APP_ORIGIN, claimUrl } from "@/lib/urls";
import type { SiteModel } from "./model";


export function isExpired(site: Site): boolean {
  if (site.status !== "preview" || site.source === "demo") return false;
  if (site.content.removedAt) return true;
  return Boolean(site.previewExpiresAt) && new Date(site.previewExpiresAt!).getTime() < Date.now();
}

/** The SiteZero bar on previews and samples. Live (claimed) sites never show it. */
export function PreviewBar({ site, name }: { site: Site; name: string }) {
  if (site.status !== "preview") return null;
  const sample = site.source === "demo";
  return (
    <div className="sz-bar sticky top-0 z-50 flex items-center justify-center gap-3 px-4 text-sm sm:gap-4">
      <p className="min-w-0 truncate">
        {sample ? (
          <>
            <span className="sm:hidden">Sample site by SiteZero</span>
            <span className="hidden sm:inline">Sample website for a fictional business, built by SiteZero.</span>
          </>
        ) : (
          <>
            <span className="sm:hidden">
              Preview by <strong>SiteZero</strong>
            </span>
            <span className="hidden sm:inline">
              Free preview of {name}&apos;s new website, built by <strong>SiteZero</strong>.
            </span>
          </>
        )}
      </p>
      {sample ? (
        <a className="sz-bar-btn" href="/start">
          Build yours free
        </a>
      ) : (
        <>
          <a className="sz-bar-btn" href={claimUrl(site.slug)}>
            Claim this site
          </a>
          <a className="shrink-0 underline underline-offset-2 opacity-80 hover:opacity-100" href={`/remove/${site.slug}`} rel="nofollow">
            <span className="sm:hidden">Remove</span>
            <span className="hidden sm:inline">Remove preview</span>
          </a>
        </>
      )}
    </div>
  );
}

const SCHEMA_TYPES: Record<Site["industry"], string> = {
  hvac: "HVACBusiness",
  plumbing: "Plumber",
  roofing: "RoofingContractor",
  electrical: "Electrician",
  "pest-control": "HomeAndConstructionBusiness",
  painting: "HousePainter",
  decks: "GeneralContractor",
  remodeling: "GeneralContractor",
  landscaping: "HomeAndConstructionBusiness",
  "garage-doors": "HomeAndConstructionBusiness",
  flooring: "HomeAndConstructionBusiness",
  handyman: "HomeAndConstructionBusiness",
  cleaning: "HomeAndConstructionBusiness",
  "carpet-cleaning": "HomeAndConstructionBusiness",
  "junk-removal": "LocalBusiness",
  "tree-service": "HomeAndConstructionBusiness",
  "pressure-washing": "HomeAndConstructionBusiness",
  fencing: "HomeAndConstructionBusiness",
};

/** "8:00 AM" -> "08:00" */
function to24h(t: string): string | null {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*([AP])M$/i.exec(t.trim().replace(/\u202f|\u2009/g, " "));
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "P") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`;
}

/** Google's "Monday: 8:00 AM – 5:00 PM" lines as schema.org opening hours. */
function openingHours(m: SiteModel) {
  const out: { "@type": string; dayOfWeek: string; opens: string; closes: string }[] = [];
  for (const { day, time } of m.hours) {
    if (/24 hours/i.test(time)) {
      out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: day, opens: "00:00", closes: "23:59" });
      continue;
    }
    for (const range of time.split(",")) {
      const [a, b] = range.split(/\s*[–-]\s*/);
      if (!a || !b) continue;
      // "8:00 – 11:00 AM": the first time takes the second's AM/PM.
      const suffix = /([AP]M)$/i.exec(b.trim())?.[1] ?? "";
      const opens = to24h(/[AP]M$/i.test(a.trim()) ? a : `${a} ${suffix}`);
      const closes = to24h(b);
      if (opens && closes) out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: day, opens, closes });
    }
  }
  return out.length ? out : undefined;
}

const absolute = (src: string) => (src.startsWith("http") ? src : `${APP_ORIGIN}${src}`);

export function LocalBusinessJsonLd({ m, site }: { m: SiteModel; site: Site }) {
  const b = site.business;
  const business = {
    "@context": "https://schema.org",
    "@type": SCHEMA_TYPES[site.industry],
    "@id": `${m.url}#business`,
    name: m.name,
    url: m.url,
    description: m.about ?? m.subheadline,
    telephone: m.phone,
    logo: m.logo ? absolute(m.logo.src) : undefined,
    image: absolute(m.hero.src),
    address: b.formattedAddress
      ? {
          "@type": "PostalAddress",
          streetAddress: b.street,
          addressLocality: b.city,
          addressRegion: b.region,
          postalCode: b.postalCode,
          addressCountry: "US",
        }
      : undefined,
    geo: b.lat && b.lng ? { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lng } : undefined,
    areaServed: m.areas.map((name) => ({ "@type": "City", name })),
    openingHoursSpecification: openingHours(m),
    hasMap: m.mapsUrl,
    sameAs: m.mapsUrl ? [m.mapsUrl] : undefined,
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${m.industryLabel} services`,
      itemListElement: m.services.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.title, description: s.description, url: s.href },
      })),
    },
    aggregateRating:
      m.rating && m.reviewCount && !m.reviewsAreSamples
        ? { "@type": "AggregateRating", ratingValue: m.rating, reviewCount: m.reviewCount }
        : undefined,
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: m.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  // FAQ markup only describes questions the page actually shows.
  return <JsonLd data={m.faqs.length && !m.hidden.includes("faq") ? [business, faq] : [business]} />;
}

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function ReviewSource({ m, className }: { m: SiteModel; className?: string }) {
  if (m.reviewsAreSamples) return <p className={className}>Sample reviews shown for illustration.</p>;
  return (
    <p className={className}>
      Reviews from Google
      {m.mapsUrl ? (
        <>
          {" · "}
          <a href={m.mapsUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            See all on Google
          </a>
        </>
      ) : null}
    </p>
  );
}

export function PoweredBy({ className }: { className?: string }) {
  return (
    <p className={className}>
      Website by{" "}
      <a href="https://mysitezero.com" className="underline underline-offset-2">
        SiteZero
      </a>
    </p>
  );
}

export function ExpiredNotice({ site, name, children }: { site: Site; name: string; children?: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#F4F7FF] px-6 text-[#0B1B3F]" style={{ fontFamily: "system-ui, sans-serif" }}>
      <div className="max-w-md text-center">
        {site.content.removedAt ? (
          <>
            <h1 className="text-2xl font-bold">This preview was removed</h1>
            <p className="mt-3 text-[#4A5878]">The preview of {name}&apos;s website has been taken down and is no longer online.</p>
          </>
        ) : (
          <>
        <h1 className="text-2xl font-bold">This preview has ended</h1>
        <p className="mt-3 text-[#4A5878]">
          The free preview of {name}&apos;s website is no longer online. If this is your business, you can still
          claim it and go live today.
        </p>
        <a
          href={claimUrl(site.slug)}
          className="mt-6 inline-block rounded-xl bg-[#2563FF] px-5 py-3 font-semibold text-white"
        >
          Claim this site
        </a>
          </>
        )}
        {children}
      </div>
    </main>
  );
}

/**
 * Printed on every unclaimed preview: what claiming means, in plain terms, so the page can't be
 * mistaken for a "free site, locked contract" pitch.
 */
export function PreviewTerms({ site, name }: { site: Site; name: string }) {
  if (site.status !== "preview" || site.source === "demo") return null;
  return (
    <section aria-label="About this preview" className="bg-[#0B1B3F] px-6 py-10 text-white" style={{ fontFamily: "system-ui, sans-serif" }}>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <h2 className="text-xl font-bold">This is a free preview, not a live website</h2>
          <p className="mt-2 text-[15px] text-[#C9D6F5]">
            SiteZero built it from {name}&apos;s public Google listing. Search engines can&apos;t see it, and it comes down on its own if it isn&apos;t claimed. Photos marked &ldquo;Sample photo&rdquo; are stand-ins until you add your own.
          </p>
        </div>
        <div>
          <h3 className="font-bold">If you claim it</h3>
          <ul className="mt-2 space-y-1.5 text-[15px] text-[#C9D6F5]">
            <li>No contract. Cancel online anytime.</li>
            <li>Your domain is registered in your name.</li>
            <li>Your words and photos are yours to take with you.</li>
          </ul>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
            <a href={claimUrl(site.slug)} className="font-bold underline underline-offset-4">Claim this site</a>
            <a href={`/remove/${site.slug}`} rel="nofollow" className="underline underline-offset-4 opacity-80 hover:opacity-100">Remove this preview</a>
          </p>
        </div>
      </div>
    </section>
  );
}
