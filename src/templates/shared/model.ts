import { BUDGETS } from "../budgets";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { STOCK, stockUrl } from "@/lib/stock";
import type { Review, SectionKey, ServiceItem, Site } from "@/lib/types";
import { hasServicePages } from "@/lib/features";
import { comingSoon } from "@/lib/addon-flags";
import { slugify } from "@/lib/slug";
import { photoUrl, siteUrl } from "@/lib/urls";
import { TRADE_STYLES, resolveStyle } from "../styles/trades";
import type { FooterStyle } from "./Footers";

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
  /** Budget choices for request forms; unset for trades that don't ask */
  budgets?: string[];
  /** "Hablamos español" section, when the owner turned it on */
  spanish?: NonNullable<Site["content"]["spanish"]>;
  hours: { day: string; time: string }[];
  open24h: boolean;
  /** href is set when the plan includes service pages */
  services: (ServiceItem & { slug: string; href?: string })[];
  /** Short trust facts from the business's own website, e.g. "Since 2005" */
  trustFacts: string[];
  /** e.g. "Open 6 days a week", worked out from the Google hours */
  openDays?: string;
  /** Absolute address of the site's home page */
  url: string;
  faqs: { q: string; a: string }[];
  /** Owner's own "How it works" steps (each design has its own default). */
  steps?: { title: string; body: string }[];
  /** Sections the owner turned off. */
  hidden: SectionKey[];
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
  /** Which footer design this site uses (set by its design, so sites end differently). */
  footer: FooterStyle;
  /** Instant price estimate ranges (only when the add-on is active or the plan includes it). */
  estimates: { service: string; low: number; high: number; note?: string }[];
  /** Booking page for "Pick a time" (live sites on plans with booking, when the owner turned it on). */
  bookingUrl?: string;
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

  const uploaded: Photo[] = (site.content.photos ?? []).map((src) => ({ src, alt: `${b.name}`, stock: false }));
  const google = site.content.useStockPhotos ? [] : (b.photos ?? []);
  const own: Photo[] = [...uploaded, ...google.map((p) => ({ src: photoUrl(p, 1600), alt: `${b.name}`, stock: false }))];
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
    // Previews never show a street address: many owners work from home.
    address: site.status === "preview" && site.source !== "demo" ? undefined : b.formattedAddress,
    mapsUrl: b.googleMapsUri,
    rating: b.rating,
    reviewCount: b.reviewCount,
    // Reviewers shown as "Maria G." rather than full names.
    reviews: pickReviews(b.reviews ?? [], site.content.featuredReviews).map((r) => ({ ...r, author: shortName(r.author) })),
    reviewsAreSamples: site.source === "demo",
    budgets: site.content.hideBudget ? undefined : BUDGETS[site.industry],
    spanish: site.content.spanish,
    hours,
    open24h: hours.length === 7 && hours.every((h) => /24 hours/i.test(h.time)),
    services: (site.content.services?.length ? site.content.services : profile.defaultServices).map((s) => {
      const slug = slugify(s.title);
      return { ...s, slug, href: hasServicePages(site) ? `${siteUrl(site)}/services/${slug}` : undefined };
    }),
    url: siteUrl(site),
    trustFacts: site.content.trustFacts ?? [],
    openDays: site.content.hideOpenDays ? undefined : openDaysLine(hours),
    faqs: site.content.faqs?.length ? site.content.faqs : profile.faqs,
    steps: site.content.steps?.length ? site.content.steps : undefined,
    hidden: site.content.hiddenSections ?? [],
    areas,
    hero: photos[0],
    gallery: photos.slice(1, 4),
    headline: site.content.headline,
    subheadline: site.content.subheadline,
    about: site.content.about,
    industryLabel: profile.label,
    isPreview: site.status === "preview",
    footer: footerFor(site),
    estimates: !comingSoon("estimate") && (site.plan === "ai" || site.content.addons?.estimate?.since) ? (site.content.estimates ?? []) : [],
    bookingUrl: site.status === "active" && (site.plan === "leads" || site.plan === "ai") && site.content.booking?.enabled ? site.content.booking.url : undefined,
    logo: site.content.logo?.url
      ? { src: site.content.logo.url, icon: false, light: Boolean(site.content.logo.light) }
      : b.logo?.url
        ? { src: b.logo.url, icon: b.logo.icon, light: Boolean(b.logo.light) }
        : undefined,
  };
}

/** "Open 7 days a week" or "Open 6 days a week" from Google's hours; nothing for 5 or fewer. */
function openDaysLine(hours: { day: string; time: string }[]): string | undefined {
  if (hours.length !== 7) return undefined;
  const open = hours.filter((h) => !/closed/i.test(h.time)).length;
  if (open === 7) return hours.every((h) => /24 hours/i.test(h.time)) ? "Open 24/7" : "Open 7 days a week";
  return open === 6 ? "Open 6 days a week" : undefined;
}

/** "Maria Gonzalez" -> "Maria G." (single names and initials are kept as they are). */
export function shortName(full: string): string {
  const parts = full.trim().split(/\s+/);
  if (parts.length < 2) return full.trim();
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

/** Whether a section the owner can turn off is showing. */
export const shows = (m: Pick<SiteModel, "hidden">, key: SectionKey) => !m.hidden.includes(key);

/** A stable name for a Google review, so the owner's picks survive Google refreshing the list. */
export const reviewKey = (r: Pick<Review, "author" | "text">) => `${r.author.trim()}|${r.text.trim().slice(0, 60)}`;

/** The owner's picked reviews in their order; reviews they didn't pick are left out. */
function pickReviews(all: Review[], picks?: string[]): Review[] {
  if (!picks?.length) return all;
  const byKey = new Map(all.map((r) => [reviewKey(r), r]));
  const chosen = picks.map((k) => byKey.get(k)).filter((r): r is Review => Boolean(r));
  // If Google dropped every picked review, fall back to what Google shows now.
  return chosen.length ? chosen : all;
}

const FOOTER_BY_LAYOUT: Record<string, FooterStyle> = { split: "columns", photo: "band", editorial: "statement", craft: "card", planner: "ledger", estate: "statement" };
const FOOTER_BY_BESPOKE: Partial<Record<Site["industry"], FooterStyle>> = { hvac: "band", roofing: "columns", plumbing: "card", electrical: "statement", "pest-control": "ledger" };

/** Each design ends with its own footer; the trade-specific designs each get one too. */
export function footerFor(site: Site): FooterStyle {
  const styles = TRADE_STYLES[site.industry].styles;
  const layout = styles[resolveStyle(site.slug, site.content.style, styles.length)]?.layout ?? "split";
  return layout === "bespoke" ? (FOOTER_BY_BESPOKE[site.industry] ?? "columns") : (FOOTER_BY_LAYOUT[layout] ?? "columns");
}
