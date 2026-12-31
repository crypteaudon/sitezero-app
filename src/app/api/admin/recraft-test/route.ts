import { connection } from "next/server";
import { getAdmin } from "@/lib/admin";

export const maxDuration = 300;

/**
 * Admin only: Recraft bake-off. Draws logo symbols (no text) for three test businesses
 * with a few Recraft vector models, side by side. About 8¢ per image; ?n= sets images per cell (1–4).
 */
const MODELS = ["recraftv4_1_vector", "recraftv4_1_utility_vector"];
const BUSINESSES = [
  { name: "The Landscape Addict", trade: "landscaping and lawn care", idea: "growth, care, a well-kept yard", colors: [[46, 90, 58], [232, 163, 61]] },
  { name: "Brushline Painting", trade: "house painting", idea: "a clean painted line, precision, fresh color", colors: [[158, 43, 37], [26, 26, 26]] },
  { name: "Handyman Fixer Co.", trade: "handyman home repair", idea: "dependable fixes around the house", colors: [[31, 78, 61], [232, 163, 61]] },
];

function prompt(b: (typeof BUSINESSES)[number]) {
  return (
    `Professional logo symbol for "${b.name}", a ${b.trade} company. The mark suggests ${b.idea}. ` +
    `Bold flat geometric mark, solid filled shapes with clever negative space, two colors, simple enough to read at 32 pixels, centered on a plain white background. ` +
    `No text, no letters, no words, no mockup, no gradients, no shadows. Award-winning trade logo, Dribbble quality.`
  );
}

async function generate(model: string, b: (typeof BUSINESSES)[number], n: number): Promise<string[] | string> {
  const res = await fetch("https://external.api.recraft.ai/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RECRAFT_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: prompt(b),
      model,
      n,
      size: "1024x1024",
      controls: { colors: b.colors.map((rgb) => ({ rgb })), background_color: { rgb: [255, 255, 255] }, ...(model.startsWith("recraftv3") ? { no_text: true } : {}) },
    }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) return `${res.status}: ${JSON.stringify(body).slice(0, 300)}`;
  return ((body?.data ?? []) as { url?: string }[]).map((d) => d.url ?? "").filter(Boolean);
}

export async function GET(req: Request) {
  await connection();
  if (!(await getAdmin())) return new Response("Admins only", { status: 401 });
  if (!process.env.RECRAFT_API_KEY) return new Response("RECRAFT_API_KEY isn't set.", { status: 500 });
  const url = new URL(req.url);
  const n = Math.min(4, Math.max(1, Number(url.searchParams.get("n")) || 3));
  const only = url.searchParams.get("model");
  const models = only ? MODELS.filter((m) => m === only) : MODELS;
  const started = Date.now();
  // One at a time: Recraft rate-limits parallel requests.
  const results: { b: (typeof BUSINESSES)[number]; m: string; out: string[] | string }[] = [];
  for (const b of BUSINESSES) for (const m of models) {
    let out = await generate(m, b, n).catch((e) => String(e));
    if (typeof out === "string" && out.startsWith("429")) { await new Promise((r) => setTimeout(r, 4000)); out = await generate(m, b, n).catch((e) => String(e)); }
    results.push({ b, m, out });
  }
  const rows = BUSINESSES.map((b) => {
    const cells = models
      .map((m) => {
        const r = results.find((x) => x.b === b && x.m === m)!;
        const inner = typeof r.out === "string" ? `<p class="err">${r.out.replace(/</g, "&lt;")}</p>` : r.out.map((u) => `<img src="${u}" alt="">`).join("");
        return `<td><b>${m}</b><div class="imgs">${inner}</div></td>`;
      })
      .join("");
    return `<tr><th>${b.name}</th>${cells}</tr>`;
  }).join("");
  const count = results.reduce((t, r) => t + (Array.isArray(r.out) ? r.out.length : 0), 0);
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>Recraft bake-off</title><style>body{font-family:system-ui;background:#eef2f7;margin:20px}td,th{vertical-align:top;background:#fff;padding:10px;border-radius:10px}table{border-spacing:8px}.imgs{display:grid;grid-template-columns:repeat(${n},1fr);gap:6px}img{width:100%;max-width:220px;border:1px solid #ddd;border-radius:8px}.err{color:#b00}</style><h1>Recraft bake-off: ${count} images in ${Math.round((Date.now() - started) / 1000)}s (about $${(count * 0.08).toFixed(2)})</h1><table>${rows}</table>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}
