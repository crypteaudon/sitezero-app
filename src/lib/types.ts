export const INDUSTRIES = [
  "hvac",
  "plumbing",
  "roofing",
  "electrical",
  "pest-control",
  "painting",
  "decks",
  "remodeling",
  "landscaping",
  "garage-doors",
  "flooring",
  "handyman",
  "cleaning",
  "carpet-cleaning",
  "junk-removal",
  "tree-service",
  "pressure-washing",
  "fencing",
] as const;

export type Industry = (typeof INDUSTRIES)[number];

export function isIndustry(value: unknown): value is Industry {
  return typeof value === "string" && (INDUSTRIES as readonly string[]).includes(value);
}

export type SiteStatus = "preview" | "active" | "cancelled";
export type SiteSource = "inbound" | "outbound" | "demo";

export interface Review {
  author: string;
  rating: number;
  text: string;
  /** e.g. "2 months ago", as Google reports it */
  when?: string;
}

/** Facts about the business. Only real, sourced data goes here (Google Business Profile or the owner). */
export interface BusinessData {
  name: string;
  phone?: string;
  email?: string;
  formattedAddress?: string;
  street?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  rating?: number;
  reviewCount?: number;
  /** One line per day, e.g. "Monday: 8:00 AM – 5:00 PM" */
  hours?: string[];
  reviews?: Review[];
  /** Google Places photo resource names; served through /api/photo */
  photos?: string[];
  googleMapsUri?: string;
  lat?: number;
  lng?: number;
  /** Google's category label, e.g. "Plumber" */
  category?: string;
  /** The business's current website, from its Google listing */
  website?: string;
  /**
   * Logo found on the current website. `icon`: a square mark that needs the name beside it.
   * `light`: a white or very light logo that needs a dark background.
   */
  logo?: { url: string; icon: boolean; light?: boolean };
}

export interface ServiceItem {
  title: string;
  description: string;
}

/** The written body of one service page (Site + Leads and Site + AI plans). */
export interface ServicePageContent {
  intro: string;
  sections: { heading: string; body: string }[];
  faqs: { q: string; a: string }[];
}

/** Sections an owner can hide. `feature` is the trade's own section (e.g. "A yard through the seasons"). */
export type SectionKey = "facts" | "feature" | "steps" | "about" | "reviews" | "areas" | "faq";

/** Owner-editable content. Anything left empty falls back to the industry defaults. */
/** One check from the lead engine's website report (outbound "rebuild" leads). */
export interface SiteAuditCheck {
  id: string;
  title: string;
  weight: number;
  score: number;
  status: "pass" | "partial" | "fail";
  finding: string;
  recommendation: string;
}

/** The engine's report on the business's current website, shown at /report/[slug]. */
export interface SiteAudit {
  /** The site that was checked. */
  url: string;
  score: number;
  label: "Strong" | "Fair" | "Needs work";
  checkedAt: string;
  checks: SiteAuditCheck[];
}

export type SiteDesignCheck = SiteAuditCheck;

/** A separate grade for how the current website looks to a visitor (from screenshots). Shown at /report/[slug]. */
export interface SiteDesign {
  url: string;
  score: number;
  label: "Strong" | "Fair" | "Needs work";
  checkedAt: string;
  checks: SiteDesignCheck[];
}

export interface SiteContent {
  headline?: string;
  subheadline?: string;
  about?: string;
  services?: ServiceItem[];
  serviceAreas?: string[];
  /** Which of the trade's designs to use (0-based). Unset: picked from the slug so neighbors differ. */
  style?: number;
  /** Show labeled stock photos instead of the business's Google photos (set when those don't show the work). */
  useStockPhotos?: boolean;
  /** Add-ons bought from the dashboard (lib/addons.ts). */
  addons?: Partial<Record<"logo" | "brand_kit" | "estimate", { since: string; sessionId: string; subscriptionId: string | null; price: number }>>;
  /** Logo builder progress and the delivered logo (Logo design and Brand kit add-ons). */
  logoDesign?: import("./logo/types").LogoDesign;
  /** Price ranges for the Instant price estimate add-on, one per service title. */
  estimates?: { service: string; low: number; high: number; note?: string }[];
  /** Monthly results email: the last month sent (YYYY-MM), and whether the owner turned it off. */
  reportEmail?: { lastSent?: string; off?: boolean };
  /**
   * Short trust facts the business's own website states plainly, e.g. "Since 2005",
   * "Family-owned", "Licensed & insured". Never written by us.
   */
  trustFacts?: string[];
  /** Photos the owner uploaded in the dashboard (public URLs). Shown before Google's and stock. */
  photos?: string[];
  /** Logo the owner uploaded; replaces one found on their old website. `light`: needs a dark chip. */
  logo?: { url: string; light?: boolean };
  /** Owner-chosen brand colors (hex). Replace the design's button and accent colors. */
  brand?: { primary: string; accent?: string };
  /** Owner turned off the "Open 6 days a week" line under the call button */
  hideOpenDays?: boolean;
  /** Set when the business asked us to take its preview down. The preview then stays offline. */
  removedAt?: string;
  /** When the owner dismissed the first-sign-in welcome on the Website page. */
  welcomedAt?: string;
  /** Owner's own questions and answers; replaces the trade's standard FAQs when set. */
  faqs?: { q: string; a: string }[];
  /** Owner's own "How it works" steps; replaces the design's standard steps when set. */
  steps?: { title: string; body: string }[];
  /** Sections the owner turned off. */
  hiddenSections?: SectionKey[];
  /** Google reviews the owner picked to show, in order (keys from reviewKey()). Unset: the first three. */
  featuredReviews?: string[];
  /** Turns off the budget question on request forms (higher-ticket trades ask it by default). */
  hideBudget?: boolean;
  /** Owner mobile numbers (E.164) allowed to text photos to the site */
  photoPhones?: string[];
  /** When the owner's own domain was first seen connected (we email them once). */
  domainConnectedAt?: string;
  /** A new domain the owner is buying through us (paid at cost, then registered in their name). */
  domainPurchase?: {
    domain: string;
    price: number;
    sessionId: string;
    status: "pending" | "registered" | "failed";
    orderId?: string;
    error?: string;
    startedAt: string;
    registeredAt?: string;
  };
  /** When the owner asked us to connect their domain for them. */
  domainHelpAt?: string;
  /** Report on the business's current website (outbound rebuild leads only). */
  audit?: SiteAudit;
  /** Design grade of the business's current website (separate from the technical audit). */
  design?: SiteDesign;
  /** "Hablamos español" section, translated by Claude from the English content */
  spanish?: { intro: string; about?: string; services: { title: string; description: string }[]; updatedAt: string };
  /** Add-ons and requests the owner made from the dashboard (fulfilled in GoHighLevel) */
  /**
   * Texting approval (US A2P 10DLC). Each business registers its own brand before its number
   * can text: missed-call text back, review requests, photo texting. Details the owner gives us
   * live in the private texting_registrations table, never here.
   */
  texting?: { status: "needs_info" | "in_review" | "approved" | "rejected"; updatedAt: string; note?: string };
  /**
   * Online booking: the "Pick a time" button on the website opens this booking page from the
   * owner's SiteZero app calendar. Only shown on plans with booking, while `enabled`.
   */
  booking?: { enabled: boolean; url: string; calendarId: string; calendarName: string; updatedAt: string };
  /** Site + AI setup our team finishes: when the AI receptionist went live and the first AI visibility report was sent. */
  ai?: { receptionistLiveAt?: string; firstReportAt?: string };
  screener?: { requestedAt: string; hours: string; status: "requested" | "active" };
  winterPause?: { requestedAt: string; start: string; months: number; status: "requested" | "active" };
    /** Service page bodies, keyed by the service's URL slug */
  servicePages?: Record<string, ServicePageContent>;
  /** Set when copy was drafted from the business's current website */
  research?: { website: string; at: string };
}

export type PlanId = "site" | "leads" | "ai";

export interface Site {
  id: string;
  slug: string;
  status: SiteStatus;
  industry: Industry;
  source: SiteSource;
  business: BusinessData;
  content: SiteContent;
  customDomain?: string | null;
  /** Paid plan once claimed; null for previews */
  plan?: PlanId | null;
  /** GoHighLevel sub-account linked to this site (set when they buy a plan) */
  ghlLocationId?: string | null;
  previewExpiresAt?: string | null;
  createdAt: string;
}
