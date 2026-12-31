/**
 * Custom symbols drawn by the AI designer, as a small SVG on a 100×100 grid. Only plain shapes with
 * color tokens (primary, accent, ink, white, none) survive; everything else is dropped.
 */
const TAGS = new Set(["path", "circle", "rect", "ellipse", "polygon", "polyline", "line", "g"]);
const NUM = /^-?[\d.]+(e-?\d+)?$/;
const PATH = /^[MmLlHhVvCcSsQqTtAaZzEe0-9.,\s+-]+$/;
const TOKENS = new Set(["primary", "accent", "ink", "white", "none"]);
const ATTRS: Record<string, (v: string) => boolean> = {
  d: (v) => PATH.test(v) && v.length < 120000,
  points: (v) => /^[\d.,\s-]+$/.test(v),
  cx: (v) => NUM.test(v), cy: (v) => NUM.test(v), r: (v) => NUM.test(v), rx: (v) => NUM.test(v), ry: (v) => NUM.test(v),
  x: (v) => NUM.test(v), y: (v) => NUM.test(v), width: (v) => NUM.test(v), height: (v) => NUM.test(v),
  x1: (v) => NUM.test(v), y1: (v) => NUM.test(v), x2: (v) => NUM.test(v), y2: (v) => NUM.test(v),
  fill: (v) => TOKENS.has(v), stroke: (v) => TOKENS.has(v),
  "stroke-width": (v) => NUM.test(v), opacity: (v) => NUM.test(v),
  "stroke-linecap": (v) => /^(round|butt|square)$/.test(v), "stroke-linejoin": (v) => /^(round|miter|bevel)$/.test(v),
  "fill-rule": (v) => /^(evenodd|nonzero)$/.test(v),
  transform: (v) => /^((translate|rotate|scale|matrix)\([\d.,\se-]+\)\s*)+$/.test(v),
};

export function cleanSymbol(raw: unknown): string | undefined {
  // Hand-drawn symbols are small; symbols from the image model (Recraft) can be a few hundred paths.
  if (typeof raw !== "string" || raw.length > 400000) return undefined;
  const out: string[] = [];
  let depth = 0, shapes = 0;
  const re = /<\s*(\/?)\s*([a-z]+)\b([^>]*?)(\/?)\s*>/gi;
  for (const m of raw.matchAll(re)) {
    const [, close, tagRaw, attrs, self] = m;
    const tag = tagRaw!.toLowerCase();
    if (!TAGS.has(tag)) continue;
    if (close) {
      if (tag === "g" && depth > 0) { out.push("</g>"); depth--; }
      continue;
    }
    const kept: string[] = [];
    for (const a of attrs!.matchAll(/([a-z-]+)\s*=\s*"([^"]*)"/gi)) {
      const k = a[1]!.toLowerCase(), v = a[2]!.trim();
      if (ATTRS[k]?.(v)) kept.push(`${k}="${v}"`);
    }
    if (tag === "g") {
      if (self) continue;
      out.push(`<g ${kept.join(" ")}>`);
      depth++;
    } else {
      out.push(`<${tag} ${kept.join(" ")}/>`);
      shapes++;
    }
  }
  while (depth-- > 0) out.push("</g>");
  return shapes > 0 && shapes <= 400 ? out.join("") : undefined;
}

/** Symbol markup with its color tokens filled in, placed in a box at (x, y) of size s. */
export function symbolAt(sym: string, x: number, y: number, s: number, colors: Record<"primary" | "accent" | "ink" | "white", string>): string {
  const body = sym.replace(/(fill|stroke)="(primary|accent|ink|white)"/g, (_m, k: string, t: keyof typeof colors) => `${k}="${colors[t]}"`);
  // Shapes without a fill default to the main color, not black.
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s / 100).toFixed(4)})" fill="${colors.primary}">${body}</g>`;
}
