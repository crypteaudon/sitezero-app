import "server-only";
import { z } from "zod";
import { hasClaude } from "../config";
import { INDUSTRY_PROFILES } from "../industries";
import { slugify } from "../slug";
import type { ServicePageContent, Site } from "../types";
import { callTool } from "./claude";

// Writes the body of each service page (Site + Leads and Site + AI plans). Pages explain the
// service itself: what it covers, signs you need it, what a visit involves. That's useful to a
// homeowner and to AI answers, without inventing anything about the business.

const Page = z.object({
  service: z.string(),
  intro: z.string().min(20).max(400),
  sections: z.array(z.object({ heading: z.string().min(3).max(80), body: z.string().min(40).max(1400) })).min(2).max(4),
  faqs: z.array(z.object({ q: z.string().min(8).max(160), a: z.string().min(10).max(500) })).max(4),
});
const Output = z.object({ pages: z.array(Page).max(8) });

const TOOL = {
  name: "service_pages",
  description: "The body text for each of the business's service pages.",
  input_schema: {
    type: "object",
    properties: {
      pages: {
        type: "array",
        items: {
          type: "object",
          properties: {
            service: { type: "string", description: "The service name exactly as given" },
            intro: { type: "string", description: "1-2 sentences, under 220 characters, saying what the service is and who it's for" },
            sections: {
              type: "array",
              description: "2-3 sections, e.g. what's included, signs you need it, what to expect. Each body is 1-2 short paragraphs separated by a blank line.",
              items: { type: "object", properties: { heading: { type: "string" }, body: { type: "string" } }, required: ["heading", "body"] },
            },
            faqs: {
              type: "array",
              description: "2-3 questions homeowners actually ask about this service, with plain answers",
              items: { type: "object", properties: { q: { type: "string" }, a: { type: "string" } }, required: ["q", "a"] },
            },
          },
          required: ["service", "intro", "sections", "faqs"],
        },
      },
    },
    required: ["pages"],
  },
};

export async function writeServicePages(site: Site, services: { title: string; description: string }[]): Promise<Record<string, ServicePageContent> | null> {
  if (!hasClaude() || services.length === 0) return null;
  const b = site.business;
  const place = [b.city, b.region].filter(Boolean).join(", ");
  const system = `You write service pages for small home-service business websites built by SiteZero.

Write for homeowners: clear, warm, plain language, short sentences, no hype words ("premier", "top-notch", "best"), no keyword stuffing. Mention the town naturally at most once per page.

Explain the service accurately using general trade knowledge: what it covers, common signs it's needed, and what a typical visit or project involves. Each page must be specific to its service, not a reworded copy of the others.

Never claim anything about this particular business beyond the facts given: no years in business, licenses, insurance, certifications, warranties, guarantees, awards, prices, discounts, financing, same-day or 24/7 service, response times, brands carried or ratings. Don't give safety-critical do-it-yourself instructions; for gas, electrical or structural hazards, tell people to call a professional or emergency services.

Call the service_pages tool once, with one page per service.`;
  const user = `Business: ${b.name}${place ? ` in ${place}` : ""}
Trade: ${INDUSTRY_PROFILES[site.industry].label}
${site.content.about ? `What the business says about itself: ${site.content.about}\n` : ""}Service areas: ${(site.content.serviceAreas ?? (b.city ? [b.city] : [])).join(", ") || "not given"}

Services:
${services.map((s) => `- ${s.title}: ${s.description}`).join("\n")}`;

  const input = await callTool({ system, user, tool: TOOL, maxTokens: 9000, timeoutMs: 120_000 });
  const parsed = Output.safeParse(input);
  if (!parsed.success) {
    if (input) console.error("service pages: invalid output", parsed.error.issues.slice(0, 3));
    return null;
  }
  const wanted = new Map(services.map((s) => [slugify(s.title), s.title]));
  const out: Record<string, ServicePageContent> = {};
  for (const p of parsed.data.pages) {
    const slug = slugify(p.service);
    if (!wanted.has(slug)) continue;
    out[slug] = { intro: p.intro.trim(), sections: p.sections.map((x) => ({ heading: x.heading.trim(), body: x.body.trim() })), faqs: p.faqs };
  }
  return Object.keys(out).length ? out : null;
}
