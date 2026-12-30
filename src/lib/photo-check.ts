import "server-only";
import { config } from "./config";
import { INDUSTRY_PROFILES } from "./industries";
import { fetchPlacePhoto } from "./places";
import type { Industry } from "./types";

/**
 * Do a business's Google photos show its work? Looks at up to four of them. Used to switch a
 * preview to labeled stock photos when the business's own are logos, flyers, screenshots or
 * unrelated scenes. Null when it can't tell (no key, no photos, or the check failed).
 */
export async function photosShowTheWork(photoNames: string[], industry: Industry, business: string): Promise<{ related: boolean; reason: string } | null> {
  if (!config.anthropicKey || photoNames.length === 0) return null;
  const images: { type: "image"; source: { type: "base64"; media_type: string; data: string } }[] = [];
  for (const name of photoNames.slice(0, 4)) {
    const res = await fetchPlacePhoto(name, 800).catch(() => null);
    if (!res) continue;
    const type = res.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
    if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) continue;
    images.push({ type: "image", source: { type: "base64", media_type: type, data: Buffer.from(await res.arrayBuffer()).toString("base64") } });
  }
  if (images.length === 0) return null;
  const trade = INDUSTRY_PROFILES[industry].label.toLowerCase();
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": config.anthropicKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: config.anthropicModel,
        max_tokens: 300,
        tools: [
          {
            name: "record",
            description: "Record whether these photos can be the photos on this business's website.",
            input_schema: {
              type: "object",
              properties: {
                related: { type: "boolean", description: `true if most photos show ${trade} work, finished jobs, the crew, trucks or equipment, and look good enough for a website hero. false for logos, flyers, business cards, text graphics, screenshots, maps, storefront signs only, blurry or dark shots, or scenes unrelated to ${trade}.` },
                reason: { type: "string", description: "Under 120 characters." },
              },
              required: ["related", "reason"],
            },
          },
        ],
        tool_choice: { type: "tool", name: "record" },
        messages: [{ role: "user", content: [{ type: "text", text: `Google photos for ${business}, a ${trade} business.` }, ...images] }],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(40_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { content?: { type: string; input?: { related?: unknown; reason?: unknown } }[] };
    const out = data.content?.find((c) => c.type === "tool_use")?.input;
    return typeof out?.related === "boolean" ? { related: out.related, reason: String(out.reason ?? "").slice(0, 200) } : null;
  } catch {
    return null;
  }
}
