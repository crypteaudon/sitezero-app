import { INDUSTRY_PROFILES } from "@/lib/industries";
import type { Review, ServiceItem, Site } from "@/lib/types";
import { photoUrl } from "@/lib/urls";

/** Everything a template needs, with defaults filled in. Templates never read Site directly. */
export interface SiteModel {
  slug: string;
  name: string;
  phone?: string;
  telHref?: string;
  city?: string;
  region?: string;
  cityLine?: string;
  address?: string;
  mapsUrl?: string;
  rating?: number;
  reviewCount?: number;
  reviews: Review[];
  reviewsAreSamples: boolean;
  hours: { day: string; time: string }[];
  open24h: boolean;
  services: ServiceItem[];
  faqs: { q: string; a: string }[];
  areas: string[];
  photos: string[];
  headline?: string;
  subheadline?: string;
  about?: string;
  industryLabel: string;
}

export function buildModel(site: Site): SiteModel {
  const b = site.business;
  const profile = INDUSTRY_PROFILES[site.industry];
  const digits = b.phone?.replace(/[^\d+]/g, "");
  const hours = (b.hours ?? []).map((line) => {
    const idx = line.indexOf(":");
    return idx > 0 ? { day: line.slice(0, idx), time: line.slice(idx + 1).trim() } : { day: line, time: "" };
  });
  const areas = site.content.serviceAreas?.length
    ? site.content.serviceAreas
    : b.city
      ? [b.city]
      : [];

  return {
    slug: site.slug,
    name: b.name,
    phone: b.phone,
    telHref: digits ? `tel:${digits}` : undefined,
    city: b.city,
    region: b.region,
    cityLine: [b.city, b.region].filter(Boolean).join(", ") || undefined,
    address: b.formattedAddress,
    mapsUrl: b.googleMapsUri,
    rating: b.rating,
    reviewCount: b.reviewCount,
    reviews: b.reviews ?? [],
    reviewsAreSamples: site.source === "demo",
    hours,
    open24h: hours.length === 7 && hours.every((h) => /24 hours/i.test(h.time)),
    services: site.content.services?.length ? site.content.services : profile.defaultServices,
    faqs: profile.faqs,
    areas,
    photos: (b.photos ?? []).map((p) => photoUrl(p)),
    headline: site.content.headline,
    subheadline: site.content.subheadline,
    about: site.content.about,
    industryLabel: profile.label,
  };
}
