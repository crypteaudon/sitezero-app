import { INDUSTRY_PROFILES } from "@/lib/industries";
import { STOCK, stockUrl } from "@/lib/stock";
import type { Review, ServiceItem, Site } from "@/lib/types";
import { hasServicePages } from "@/lib/features";
import { slugify } from "@/lib/slug";
import { photoUrl, siteUrl } from "@/lib/urls";

export interface Photo {
  src: string;
  alt: string;
  /** True for illustrative stock photos; these are always labeled on the page */
  stock: boolean;
}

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
  /** href is set when the plan includes service pages */
  services: (ServiceItem & { slug: string; href?: string })[];
  /** Absolute address of the site's home page */
  url: string;
  faqs: { q: string; a: string }[];
  areas: string[];
  /** Hero photo: the business's own first photo, or a labeled stock photo */
  hero: Photo;
  /** Up to 3 more photos for service cards and split sections */
  gallery: Photo[];
  headline?: string;
  subheadline?: string;
  about?: string;
  industryLabel: string;
  isPreview: boolean;
  /** Logo from the business's current website. `icon` means show the name beside it. */
  logo?: { src: string; icon: boolean; light: boolean };
}

export function buildModel(site: Site): SiteModel {
  const b = site.business;
  const profile = INDUSTRY_PROFILES[site.industry];
  const digits = b.phone?.replace(/[^\d+]/g, "");
  const hours = (b.hours ?? []).map((line) => {
    const idx = line.indexOf(":");
    return idx > 0 ? { day: line.slice(0, idx), time: line.slice(idx + 1).trim() } : { day: line, time: "" };
  });
  const areas = site.content.serviceAreas?.length ? site.content.serviceAreas : b.city ? [b.city] : [];

  const own: Photo[] = (b.photos ?? []).map((p) => ({ src: photoUrl(p, 1600), alt: `${b.name}`, stock: false }));
  const stock = STOCK[site.industry];
  const stockPhotos: Photo[] = [stock.hero, ...stock.more].map((s) => ({ src: stockUrl(s.id), alt: s.alt, stock: true }));
  const photos = [...own, ...stockPhotos];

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
    services: (site.content.services?.length ? site.content.services : profile.defaultServices).map((s) => {
      const slug = slugify(s.title);
      return { ...s, slug, href: hasServicePages(site) ? `${siteUrl(site)}/services/${slug}` : undefined };
    }),
    url: siteUrl(site),
    faqs: profile.faqs,
    areas,
    hero: photos[0],
    gallery: photos.slice(1, 4),
    headline: site.content.headline,
    subheadline: site.content.subheadline,
    about: site.content.about,
    industryLabel: profile.label,
    isPreview: site.status === "preview",
    logo: b.logo?.url ? { src: b.logo.url, icon: b.logo.icon, light: Boolean(b.logo.light) } : undefined,
  };
}
