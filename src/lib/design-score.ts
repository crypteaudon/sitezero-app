import "server-only";
import { config } from "./config";
import type { SiteDesign, SiteDesignCheck } from "./types";

/**
 * Design score: a separate grade (0-100) for how a business's current website looks to a
 * visitor, from a desktop and a phone screenshot of its home page. The technical audit (Google
 * and AI readiness) never looks at the page; this does. Fixed rubric, so scores compare.
 */
export const DESIGN_RUBRIC: { id: string; title: string; weight: number; asks: string }[] = [
  { id: "current", title: "Looks current", weight: 20, asks: "Does it look like a site built in the last few years, or dated (old templates, clip art, heavy gradients, tiny boxed layout, visible counters or under-construction notes)?" },
  { id: "first_screen", title: "Clear first screen", weight: 15, asks: "Within the first screen, can a visitor tell who the business is, what it does and where?" },
  { id: "call_to_action", title: "Call or quote button easy to find", weight: 15, asks: "Is there an obvious phone number, call button or quote/booking button on the first screen?" },
  { id: "layout", title: "Clean, uncluttered layout", weight: 15, asks: "Is there clear spacing and order, or is it crowded, busy, or hard to scan?" },
  { id: "photos", title: "Real photos of the work", weight: 15, asks: "Are there photos that look like the business's own jobs, team or trucks? Generic stock or no photos scores low." },
  { id: "phone", title: "Works well on a phone", weight: 20, asks: "On the phone screenshot: readable text size, nothing cut off or overflowing sideways, buttons big enough to tap, no desktop layout shrunk down." },
];

const TOOL = {
  name: "record_design",
  description: "Record the design grade for this website's home page.",
  input_schema: {
    type: "object",
    properties: {
      visible: { type: "boolean", description: "false if the screenshots show no real home page: a blank page, an error, a security or bot check, a parked domain, or a cookie wall covering everything." },
      checks: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", enum: DESIGN_RUBRIC.map((r) => r.id) },
            status: { type: "string", enum: ["pass", "partial", "fail"] },
            finding: { type: "string", description: "One plain sentence on what you saw, addressed to the owner. No jargon. Under 200 characters." },
            recommendation: { type: "string", description: "One plain sentence on what would fix it. Under 200 characters." },
          },
          required: ["id", "status", "finding", "recommendation"],
        },
      },
    },
    required: ["visible", "checks"],
  },
};

const SYSTEM = `You grade the visual design of small home-service business websites (roofers, plumbers, cleaners and so on) from two screenshots of the home page: desktop first, then phone. Grade only what the screenshots show; don't guess at pages you can't see. Be fair: a simple, tidy site can pass. Judge it the way a homeowner choosing a contractor would. Grade every rubric item:
${DESIGN_RUBRIC.map((r) => `- ${r.id} (${r.title}): ${r.asks}`).join("\n")}
pass = no real problem; partial = works but clearly could be better; fail = a problem a visitor would notice. Findings describe what is on screen in plain words; never mention screenshots, AI or scores.`;

const POINTS = { pass: 1, partial: 0.5, fail: 0 } as const;

export function designLabel(score: number): SiteDesign["label"] {
  return score >= 75 ? "Strong" : score >= 50 ? "Fair" : "Needs work";
}

/** Grades two JPEG/PNG screenshots (base64, no data: prefix). Null when Claude is off, fails, or sees no page. */
export async function gradeDesign(input: { url: string; desktop: { data: string; mediaType: string }; phone: { data: string; mediaType: string } }): Promise<SiteDesign | null> {
  if (!config.anthropicKey) return null;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": config.anthropicKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.DESIGN_MODEL?.trim() || config.anthropicModel,
        max_tokens: 1500,
        system: SYSTEM,
        tools: [TOOL],
        tool_choice: { type: "tool", name: TOOL.name },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: `Home page of ${input.url}. Desktop:` },
              { type: "image", source: { type: "base64", media_type: input.desktop.mediaType, data: input.desktop.data } },
              { type: "text", text: "Phone:" },
              { type: "image", source: { type: "base64", media_type: input.phone.mediaType, data: input.phone.data } },
            ],
          },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(50_000),
    });
    if (!res.ok) {
      console.error("design score:", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = (await res.json()) as { content?: { type: string; name?: string; input?: unknown }[] };
    const out = data.content?.find((c) => c.type === "tool_use" && c.name === TOOL.name)?.input as
      | { visible?: boolean; checks?: { id?: string; status?: string; finding?: string; recommendation?: string }[] }
      | undefined;
    if (!out || out.visible === false || !Array.isArray(out.checks)) return null;
    const checks: SiteDesignCheck[] = [];
    for (const r of DESIGN_RUBRIC) {
      const c = out.checks.find((x) => x.id === r.id);
      const status = c?.status === "pass" || c?.status === "partial" || c?.status === "fail" ? c.status : null;
      if (!status) return null; // an incomplete grade isn't a grade
      checks.push({
        id: r.id,
        title: r.title,
        weight: r.weight,
        score: Math.round(r.weight * POINTS[status] * 10) / 10,
        status,
        finding: String(c?.finding ?? "").slice(0, 300),
        recommendation: String(c?.recommendation ?? "").slice(0, 300),
      });
    }
    const score = Math.round(checks.reduce((s, c) => s + c.score, 0));
    return { url: input.url, score, label: designLabel(score), checkedAt: new Date().toISOString(), checks };
  } catch (err) {
    console.error("design score failed:", err);
    return null;
  }
}
