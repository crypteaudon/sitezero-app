import "server-only";
import { revalidateTag } from "next/cache";
import { INDUSTRY_PROFILES } from "../industries";
import { callTool } from "../research/claude";
import { getSiteForDashboard, siteTag, updateSite } from "../sites";
import { APP_ORIGIN, siteUrl } from "../urls";
import type { Site } from "../types";
import { buildModel } from "@/templates/shared/model";
import { fallbackVoice, type BrandSource } from "./brand";
import type { BrandVoice, LogoConfig } from "./types";

/** Public URL of a delivered logo file (cache-busted by delivery time). */
export const logoFileUrl = (site: Pick<Site, "slug" | "content">, file: string) =>
  `${APP_ORIGIN}/api/logo/${site.slug}/${file}?v=${encodeURIComponent((site.content.logoDesign?.deliveredAt ?? "").replace(/\D/g, "").slice(0, 14))}`;

export function brandSourceFor(site: Site): BrandSource | null {
  const d = site.content.logoDesign;
  if (!d?.final) return null;
  const b = site.business;
  const live = site.status === "active";
  const model = buildModel(site);
  return {
    slug: site.slug,
    name: b.name,
    industry: site.industry,
    trade: INDUSTRY_PROFILES[site.industry].label,
    ...(b.city ? { city: [b.city, b.region].filter(Boolean).join(", ") } : {}),
    ...(b.phone ? { phone: b.phone } : {}),
    ...(b.email ? { email: b.email } : {}),
    ...(live ? { website: siteUrl(site) } : {}),
    ...(d.input?.contactName ? { contactName: d.input.contactName } : {}),
    ...(d.input?.contactTitle ? { contactTitle: d.input.contactTitle } : {}),
    config: d.final,
    voice: d.voice ?? fallbackVoice(b.name, INDUSTRY_PROFILES[site.industry].label, b.city),
    photos: [model.hero, ...model.gallery].filter(Boolean).slice(0, 4),
  };
}

const VOICE_TOOL = {
  name: "brand_voice",
  description: "Write the brand voice section of a small local business's brand kit.",
  input_schema: {
    type: "object",
    properties: {
      mission: { type: "string", description: "One sentence." },
      elevatorPitch: { type: "string", description: "2–3 sentences, spoken out loud." },
      taglines: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3, description: "Short, under 6 words each." },
      bioShort: { type: "string", description: "Under 150 characters, for Instagram or Google." },
      bioLong: { type: "string", description: "3–4 sentences, for Facebook About or Google Business description." },
      traits: { type: "array", minItems: 3, maxItems: 3, items: { type: "object", properties: { trait: { type: "string" }, meaning: { type: "string" } }, required: ["trait", "meaning"] } },
      dos: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 4 },
      donts: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 4 },
    },
    required: ["mission", "elevatorPitch", "taglines", "bioShort", "bioLong", "traits", "dos", "donts"],
  },
} as const;

/** Writes the brand voice with Claude from public facts only; falls back to a plain version. */
export async function writeVoice(site: Site): Promise<BrandVoice> {
  const b = site.business;
  const trade = INDUSTRY_PROFILES[site.industry].label;
  const services = buildModel(site).services.map((s) => s.title).slice(0, 8);
  const facts = [
    `Business: ${b.name}`,
    `Trade: ${trade}`,
    b.city ? `Area: ${[b.city, b.region].filter(Boolean).join(", ")}` : "",
    services.length ? `Services: ${services.join(", ")}` : "",
    site.content.logoDesign?.input?.brief?.different ? `Why customers pick them (owner's words): ${site.content.logoDesign.input.brief.different}` : "",
    site.content.logoDesign?.input?.brief?.tagline ? `Their own tagline (use it as the first tagline): ${site.content.logoDesign.input.brief.tagline}` : "",
    site.content.logoDesign?.input?.brief?.vibes.length ? `Brand vibe: ${site.content.logoDesign.input.brief.vibes.join(", ")}` : "",
    site.content.trustFacts?.length ? `Facts the business states about itself: ${site.content.trustFacts.join("; ")}` : "",
    site.content.about ? `About (from their site): ${site.content.about.slice(0, 600)}` : "",
  ].filter(Boolean).join("\n");
  const out = (await callTool({
    system:
      "You write brand voice guides for small local home-service businesses. Plain, warm, everyday words at a 6th-grade reading level. " +
      "Use ONLY the facts given. Never invent years in business, awards, licenses, guarantees, warranties, prices, ratings, team size or claims like 'best' or 'cheapest'. " +
      "No exclamation points in taglines. No em dashes.",
    user: facts,
    tool: VOICE_TOOL as never,
    maxTokens: 1200,
    timeoutMs: 30_000,
  })) as BrandVoice | null;
  if (out && out.mission && out.taglines?.length && out.traits?.length) return out;
  return fallbackVoice(b.name, trade, b.city);
}

/**
 * Delivers a logo: saves it as final, puts it on the site, and for a brand kit also writes the voice
 * and sets the site's brand colors.
 */
export async function deliverLogo(site: Site, config: LogoConfig, withKit: boolean): Promise<Site> {
  const d = site.content.logoDesign ?? { rounds: 0 };
  const deliveredAt = new Date().toISOString();
  const voice = withKit ? (d.voice ?? (await writeVoice(site))) : d.voice;
  const next = { ...d, final: config, deliveredAt, ...(voice ? { voice } : {}) };
  delete next.pending;
  delete next.options;
  const draft = { ...site, content: { ...site.content, logoDesign: next } };
  await updateSite(site.id, {
    content: {
      logoDesign: next,
      logo: { url: logoFileUrl(draft, "logo-primary.svg") },
      ...(withKit ? { brand: { primary: config.primary, accent: config.accent } } : {}),
    },
  });
  revalidateTag(siteTag(site.slug), { expire: 0 });
  if (site.customDomain) revalidateTag(`domain:${site.customDomain}`, { expire: 0 });
  return (await getSiteForDashboard(site.id)) ?? draft;
}
