import type { Industry, SectionKey, Site } from "@/lib/types";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { VISIT_STEPS } from "./kit";
import { resolveStyle, TRADE_STYLES } from "./styles/trades";

/** Each trade's own section, by the title it shows on the page. */
const SIGNATURE_TITLES: Partial<Record<Industry, string>> = {
  painting: "Pick the right finish",
  decks: "What goes into a deck",
  remodeling: "How a remodel comes together",
  landscaping: "A yard through the seasons",
  "garage-doors": "Thinking about a new door?",
  flooring: "Compare materials",
  handyman: "Send us the whole list",
  cleaning: "Room by room",
  "carpet-cleaning": "Spilled something?",
  "junk-removal": "If it's in the way, ask us",
  "tree-service": "Tree work, explained",
  "pressure-washing": "Surfaces we wash",
  fencing: "Find your fence style",
};

/** The hand-built launch designs have their own feature sections. */
const BESPOKE_FEATURES: Partial<Record<Industry, string>> = {
  "pest-control": "Pests we treat",
  roofing: "What an inspection covers",
};

/** The title of the site's trade section in its current design, if the design has one. */
export function featureTitle(site: Site): string | undefined {
  const trade = TRADE_STYLES[site.industry];
  const style = trade.styles[resolveStyle(site.slug, site.content.style, trade.styles.length)];
  return style.layout === "bespoke" ? BESPOKE_FEATURES[site.industry] : trade.copy.signature ? SIGNATURE_TITLES[site.industry] : undefined;
}

/** The "How it works" steps the site's design shows when the owner hasn't written their own. */
export function defaultSteps(site: Site): { title: string; body: string }[] {
  const trade = TRADE_STYLES[site.industry];
  const style = trade.styles[resolveStyle(site.slug, site.content.style, trade.styles.length)];
  return style.layout === "bespoke" ? VISIT_STEPS : (trade.copy.steps ?? VISIT_STEPS);
}

export const defaultFaqs = (industry: Industry) => INDUSTRY_PROFILES[industry].faqs;

/** The sections an owner can switch off, in page order, with the names they see on their site. */
export function sectionChoices(site: Site): { key: SectionKey; label: string }[] {
  const feature = featureTitle(site);
  const trade = TRADE_STYLES[site.industry];
  const style = trade.styles[resolveStyle(site.slug, site.content.style, trade.styles.length)];
  // Only the Split design and the hand-built HVAC design have the highlights bar.
  const facts = style.layout === "split" || (style.layout === "bespoke" && site.industry === "hvac");
  return [
    ...(facts ? [{ key: "facts" as const, label: "Highlights bar under the top of the page" }] : []),
    ...(feature ? [{ key: "feature" as const, label: `"${feature}"` }] : []),
    { key: "steps" as const, label: "How it works" },
    { key: "about" as const, label: "About" },
    { key: "reviews" as const, label: "Reviews" },
    { key: "areas" as const, label: "Areas we serve" },
    { key: "faq" as const, label: "Common questions" },
  ];
}
