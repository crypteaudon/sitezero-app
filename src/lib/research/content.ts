import type { SiteContent } from "../types";
import type { ResearchResult } from "./index";

/** Resolves to null if the work takes longer than `ms` (or fails). */
export function withDeadline<T>(work: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([work.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

/** Site content drafted from a business's current website. */
export function researchedContent(r: ResearchResult, city?: string): SiteContent | undefined {
  const content: SiteContent = {};
  if (r.subheadline) content.subheadline = r.subheadline;
  if (r.about) content.about = r.about;
  if (r.trustFacts) content.trustFacts = r.trustFacts;
  if (r.services) content.services = r.services;
  if (r.serviceAreas) content.serviceAreas = [...new Set([...(city ? [city] : []), ...r.serviceAreas])].slice(0, 12);
  if (Object.keys(content).length === 0) return undefined;
  return { ...content, research: { website: r.website, at: new Date().toISOString() } };
}
