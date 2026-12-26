/** Small color helpers for owner-chosen brand colors (hex only). */

export function normalizeHex(input: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  return `#${h.toUpperCase()}`;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Mixes `color` toward `target` by t (0..1). */
export function mix(color: string, target: string, t: number): string {
  const a = rgb(color);
  const b = rgb(target);
  return toHex(a.map((v, i) => v + (b[i] - v) * t));
}

/** White or near-black text, whichever reads better on `bg`. */
export function textOn(bg: string, dark = "#111418"): string {
  return contrast(bg, "#FFFFFF") >= contrast(bg, dark) ? "#FFFFFF" : dark;
}

/**
 * The closest shade of `color` that reaches `ratio` against `bg` (darker on light backgrounds,
 * lighter on dark ones), so text in a brand color stays readable.
 */
export function readableOn(color: string, bg: string, ratio = 4.5): string {
  if (contrast(color, bg) >= ratio) return color;
  const toward = luminance(bg) > 0.4 ? "#000000" : "#FFFFFF";
  for (let t = 0.05; t <= 1; t += 0.05) {
    const c = mix(color, toward, t);
    if (contrast(c, bg) >= ratio) return c;
  }
  return toward;
}
