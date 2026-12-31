import "server-only";
import { Resvg } from "@resvg/resvg-js";
import { cleanSymbol } from "./symbol";

/**
 * Logo symbols drawn by Recraft's vector models. Recraft draws the mark (never the name);
 * we convert its SVG to our symbol format: shapes on a 100×100 grid with color tokens,
 * so the customer's colors, dark and one-color versions all work.
 */
const API = "https://external.api.recraft.ai/v1";
export const RECRAFT_MODELS = ["recraftv4_1_utility_vector", "recraftv4_1_vector"] as const;
export const recraftOn = () => Boolean(process.env.RECRAFT_API_KEY?.trim());

type Palette = { primary: string; accent: string; ink: string };

const rgbOf = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0) as [number, number, number];
};

async function post(path: string, body: unknown): Promise<{ data?: { url?: string }[] }> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RECRAFT_API_KEY!.trim()}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status === 429 && attempt < 3) {
      await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`Recraft ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  }
}

async function download(urls: string[]): Promise<string[]> {
  const out = await Promise.all(
    urls.map(async (u) => {
      const r = await fetch(u, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
      return r?.ok ? r.text() : "";
    }),
  );
  return out.filter((s) => s.includes("<svg"));
}

/** The prompt we send for one symbol: Claude's concept plus the rules every mark follows. */
export function markPrompt(concept: string, trade: string): string {
  return (
    `Logo symbol for a ${trade} company: ${concept.trim().replace(/\.?$/, ".")} ` +
    `Flat vector mark, bold solid shapes with clean negative space, at most two colors, simple enough to read at 32 pixels, ` +
    `centered on a plain white background. No text, no letters unless described, no mockup, no gradients, no shadows, no outline-only strokes. ` +
    `Professional trade logo quality, original, not resembling any existing brand.`
  );
}

/** Draws n symbols for one concept. Returns raw SVG text. */
export async function recraftSymbols(prompt: string, model: string, n: number, palette: Palette): Promise<string[]> {
  const r = await post("/images/generations", {
    prompt,
    model,
    n,
    size: "1024x1024",
    controls: { colors: [palette.primary, palette.accent].map((c) => ({ rgb: rgbOf(c) })), background_color: { rgb: [255, 255, 255] } },
  });
  return download((r.data ?? []).map((d) => d.url ?? "").filter(Boolean));
}

/** Polished variations of an existing symbol (image-to-image). pngDataUrl is the symbol alone on white. */
export async function recraftVariations(pngDataUrl: string, prompt: string, n: number, strength = 0.35): Promise<string[]> {
  const r = await post("/images/imageToImage", { image_url: pngDataUrl, prompt, strength, n, model: "recraftv4_1_vector" });
  return download((r.data ?? []).map((d) => d.url ?? "").filter(Boolean));
}

const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([^)]*\))$/i;
function parseColor(v: string | undefined): [number, number, number] | null {
  if (!v) return null;
  v = v.trim();
  if (!COLOR.test(v)) return null;
  if (v.startsWith("#")) return rgbOf(v.slice(0, 7));
  const n = v.match(/[\d.]+/g)?.map(Number) ?? [];
  return n.length >= 3 ? [n[0]!, n[1]!, n[2]!] : null;
}

/**
 * Converts Recraft's SVG into our symbol format: drops the white background, maps every color
 * to the nearest of primary / accent / ink (or white for cut-outs), and fits the mark into 100×100.
 */
export function toSymbol(svg: string, palette: Palette): string | undefined {
  const vb = svg.match(/viewBox="([\d.\s-]+)"/)?.[1]?.trim().split(/\s+/).map(Number);
  const [vx, vy, vw, vh] = vb && vb.length === 4 ? vb : [0, 0, 1024, 1024];
  const tokens: [string, [number, number, number]][] = [["primary", rgbOf(palette.primary)], ["accent", rgbOf(palette.accent)], ["ink", rgbOf(palette.ink)]];
  const shapes: string[] = [];
  let seenColor = false;
  for (const m of svg.matchAll(/<(path|rect|circle|ellipse|polygon)\b([^>]*?)\/?>/gi)) {
    const attrs = m[2]!;
    const fillAttr = attrs.match(/\bfill="([^"]+)"/i)?.[1] ?? attrs.match(/fill:\s*([^;"]+)/i)?.[1];
    if (fillAttr === "none") continue;
    const rgb = parseColor(fillAttr) ?? [0, 0, 0];
    const white = Math.min(...rgb) > 232;
    // White shapes before any colored one are the background; later ones are cut-outs.
    if (white && !seenColor) continue;
    let token = "white";
    if (!white) {
      seenColor = true;
      token = tokens.reduce((best, t) => (dist(rgb, t[1]) < dist(rgb, best[1]) ? t : best))[0];
    }
    const kept = attrs
      .replace(/\s(fill|style|stroke|class|id|opacity|fill-opacity)="[^"]*"/gi, "")
      .replace(/(-?\d+\.\d+)/g, (x) => String(Math.round(Number(x))));
    shapes.push(`<${m[1]!.toLowerCase()}${kept} fill="${token}"/>`);
  }
  if (!seenColor || shapes.length > 400) return undefined;
  const body = shapes.join("");
  // Measure the mark and fit it into the 100×100 grid with a small margin.
  let box: { x: number; y: number; width: number; height: number } | undefined;
  try {
    box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}">${shapes.filter((x) => !x.includes('fill="white"')).join("").replace(/fill="(primary|accent|ink)"/g, 'fill="#000"')}</svg>`).getBBox() ?? undefined;
  } catch {
    box = undefined;
  }
  const b = box && box.width > 1 && box.height > 1 ? box : { x: vx!, y: vy!, width: vw!, height: vh! };
  const k = 94 / Math.max(b.width, b.height);
  const tx = 50 - (b.x + b.width / 2) * k;
  const ty = 50 - (b.y + b.height / 2) * k;
  return cleanSymbol(`<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(5)})">${body}</g>`);
}

const dist = (a: number[], b: number[]) => (a[0]! - b[0]!) ** 2 + (a[1]! - b[1]!) ** 2 + (a[2]! - b[2]!) ** 2;

/** Runs tasks with at most `limit` in flight (Recraft rate-limits bursts). */
export async function pool<T>(tasks: (() => Promise<T>)[], limit = 3): Promise<T[]> {
  const out: T[] = new Array(tasks.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, async () => {
      while (next < tasks.length) {
        const i = next++;
        out[i] = await tasks[i]!();
      }
    }),
  );
  return out;
}
