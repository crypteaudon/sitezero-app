import type { SiteAudit, SiteAuditCheck } from "./types";

/** Plain-language gap for each check, used in the outreach email ("The biggest gap: ..."). */
const GAP: Record<string, string> = {
  https: "it doesn't load securely, so browsers can warn visitors away",
  rendered_text: "search engines and AI tools see almost no text on it",
  title_meta: "it's missing a clear page title and description for Google",
  h1: "it has no clear main heading saying what you do",
  viewport: "it isn't set up properly for phones",
  alt_text: "its photos have no descriptions for search engines",
  phone: "your phone number is hard to find",
  sitemap: "it has no sitemap to help Google find every page",
  robots_ai: "it blocks AI search tools like ChatGPT",
  llms_txt: "AI search tools like ChatGPT have trouble reading it",
  jsonld_present: "it doesn't tell Google your business details in a way Google can read",
  localbusiness_schema: "it doesn't tell Google your hours, address and phone in a way Google can read",
  faq: "it has no answers to common customer questions",
};

/** Checks that need attention, biggest point loss first. */
export function gaps(audit: SiteAudit): SiteAuditCheck[] {
  return audit.checks.filter((c) => c.status !== "pass").sort((a, b) => b.weight - b.score - (a.weight - a.score));
}

export function topGap(audit: SiteAudit): string {
  const first = gaps(audit)[0];
  if (!first) return "a few small things are holding it back";
  return GAP[first.id] ?? first.title.toLowerCase();
}
