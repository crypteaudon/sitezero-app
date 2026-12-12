import type { ReactNode } from "react";
import type { Site } from "@/lib/types";
import { claimUrl } from "@/lib/urls";
import type { SiteModel } from "./model";
import { PhoneIcon } from "./icons";

/** Loads a template's Google Fonts. React hoists <link precedence> into <head>. */
export function Fonts({ href }: { href: string }) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={href} precedence="default" />
    </>
  );
}

export function isExpired(site: Site): boolean {
  return site.status === "preview" && site.source !== "demo" && Boolean(site.previewExpiresAt) &&
    new Date(site.previewExpiresAt!).getTime() < Date.now();
}

/** The SiteZero bar on previews and samples. Live (claimed) sites never show it. */
export function PreviewBar({ site, name }: { site: Site; name: string }) {
  if (site.status !== "preview") return null;
  const sample = site.source === "demo";
  return (
    <div className="sz-bar sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2.5 text-center text-sm">
      <p>
        {sample ? (
          <>Sample website for a fictional business, built by SiteZero.</>
        ) : (
          <>
            Free preview of {name}&apos;s new website, built by <strong>SiteZero</strong>.
          </>
        )}
      </p>
      {sample ? (
        <a className="sz-bar-btn" href="/start">
          Build yours free
        </a>
      ) : (
        <a className="sz-bar-btn" href={claimUrl(site.slug)}>
          Claim this site
        </a>
      )}
    </div>
  );
}

/** Fixed call button on phones, so calling is always one tap away. */
export function MobileCallBar({ m, className }: { m: SiteModel; className: string }) {
  if (!m.telHref) return null;
  return (
    <a href={m.telHref} className={`fixed inset-x-3 bottom-3 z-40 flex items-center justify-center gap-2 md:hidden ${className}`}>
      <PhoneIcon /> Call {m.phone}
    </a>
  );
}

export function LocalBusinessJsonLd({ m, site }: { m: SiteModel; site: Site }) {
  const types: Record<Site["industry"], string> = {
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
  const b = site.business;
  const data = {
    "@context": "https://schema.org",
    "@type": types[site.industry],
    name: m.name,
    telephone: m.phone,
    address: b.formattedAddress
      ? {
          "@type": "PostalAddress",
          streetAddress: b.street,
          addressLocality: b.city,
          addressRegion: b.region,
          postalCode: b.postalCode,
        }
      : undefined,
    geo: b.lat && b.lng ? { "@type": "GeoCoordinates", latitude: b.lat, longitude: b.lng } : undefined,
    areaServed: m.areas,
    aggregateRating:
      m.rating && m.reviewCount && !m.reviewsAreSamples
        ? { "@type": "AggregateRating", ratingValue: m.rating, reviewCount: m.reviewCount }
        : undefined,
  };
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
        {children}
      </div>
    </main>
  );
}
