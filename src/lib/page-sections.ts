import "server-only";
import { db } from "./sites";
import type { SectionKey, ServiceItem, ServicePageContent, SiteContent } from "./types";

/**
 * Owner-editable page sections (FAQs, "How it works" steps, sections switched off) and the
 * unsaved draft the dashboard's live preview shows. Everything an owner sends is cleaned here,
 * so the saved content and the preview follow the same limits.
 */

export const SECTION_KEYS: SectionKey[] = ["facts", "feature", "steps", "about", "reviews", "areas", "faq"];
export const MAX_FAQS = 12;
export const MIN_STEPS = 2;
export const MAX_STEPS = 5;

const clean = (v: unknown, max: number, multiline = false): string => {
  if (typeof v !== "string") return "";
  const s = multiline ? v.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : v.replace(/\s+/g, " ").trim();
  return s.slice(0, max);
};

export function cleanFaqs(v: unknown): { q: string; a: string }[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((f) => ({ q: clean(f?.q, 160), a: clean(f?.a, 700, true) }))
    .filter((f) => f.q && f.a)
    .slice(0, MAX_FAQS);
}

export function cleanSteps(v: unknown): { title: string; body: string }[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((s) => ({ title: clean(s?.title, 60), body: clean(s?.body, 240) }))
    .filter((s) => s.title)
    .slice(0, MAX_STEPS);
}

export function cleanHidden(v: unknown): SectionKey[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((k): k is SectionKey => SECTION_KEYS.includes(k as SectionKey)))];
}

export const MAX_PAGE_SECTIONS = 6;
export const MAX_PAGE_FAQS = 6;

/** Service page bodies, keyed by service slug. Pages with no intro and no sections are dropped. */
export function cleanServicePages(v: unknown, slugs: string[]): Record<string, ServicePageContent> {
  const out: Record<string, ServicePageContent> = {};
  if (!v || typeof v !== "object") return out;
  for (const slug of slugs) {
    const p = (v as Record<string, unknown>)[slug] as Partial<ServicePageContent> | undefined;
    if (!p) continue;
    const intro = clean(p.intro, 600, true);
    const sections = (Array.isArray(p.sections) ? p.sections : [])
      .map((x) => ({ heading: clean(x?.heading, 90), body: clean(x?.body, 2000, true) }))
      .filter((x) => x.heading && x.body)
      .slice(0, MAX_PAGE_SECTIONS);
    const faqs = cleanFaqs(p.faqs).slice(0, MAX_PAGE_FAQS);
    if (intro || sections.length) out[slug] = { intro, sections, faqs };
  }
  return out;
}

/** Picked review keys, in order, at most three. */
export function cleanReviewPicks(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((k): k is string => typeof k === "string" && k.length <= 200))].slice(0, 3);
}

/** The parts of the content the live preview can show before they're saved. */
export type DraftContent = Pick<
  SiteContent,
  "headline" | "subheadline" | "about" | "services" | "serviceAreas" | "faqs" | "steps" | "hiddenSections" | "servicePages" | "featuredReviews"
>;

export function cleanDraft(v: unknown): DraftContent {
  const d = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: DraftContent = {};
  if ("headline" in d) out.headline = clean(d.headline, 120) || undefined;
  if ("subheadline" in d) out.subheadline = clean(d.subheadline, 220) || undefined;
  if ("about" in d) out.about = clean(d.about, 1500, true) || undefined;
  if (Array.isArray(d.services)) {
    const services: ServiceItem[] = d.services
      .map((s) => ({ title: clean((s as ServiceItem)?.title, 60), description: clean((s as ServiceItem)?.description, 220) }))
      .filter((s) => s.title)
      .slice(0, 12);
    if (services.length) out.services = services;
  }
  if (Array.isArray(d.serviceAreas)) {
    const areas = [...new Set(d.serviceAreas.map((a) => clean(a, 40)).filter(Boolean))].slice(0, 30);
    out.serviceAreas = areas.length ? areas : undefined;
  }
  if ("faqs" in d) out.faqs = cleanFaqs(d.faqs);
  if ("steps" in d) {
    const steps = cleanSteps(d.steps);
    out.steps = steps.length >= MIN_STEPS ? steps : undefined;
  }
  if ("hiddenSections" in d) out.hiddenSections = cleanHidden(d.hiddenSections);
  if ("featuredReviews" in d) {
    const picks = cleanReviewPicks(d.featuredReviews);
    out.featuredReviews = picks.length ? picks : undefined;
  }
  if (d.servicePages && typeof d.servicePages === "object") {
    out.servicePages = cleanServicePages(d.servicePages, Object.keys(d.servicePages as object).slice(0, 12));
  }
  return out;
}

export async function saveDraft(siteId: string, content: DraftContent): Promise<void> {
  const { error } = await db().from("site_drafts").upsert({ site_id: siteId, content, updated_at: new Date().toISOString() });
  if (error) console.error("saveDraft:", error.message);
}

export async function getDraft(siteId: string): Promise<DraftContent | null> {
  const { data, error } = await db().from("site_drafts").select("content").eq("site_id", siteId).maybeSingle();
  if (error) console.error("getDraft:", error.message);
  return (data?.content as DraftContent | undefined) ?? null;
}
