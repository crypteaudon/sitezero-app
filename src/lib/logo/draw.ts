import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseFont, type Font } from "opentype.js";
import { ICONS, type IconId } from "./icons";
import { symbolAt } from "./symbol";
import type { LogoFlourish, LogoCase, LogoConfig, LogoShape, LogoStyle, LogoType, LogoVariant } from "./types";

/**
 * Draws logos as SVG. All text is turned into outlines with the bundled open-license fonts, so the
 * files look the same everywhere (no font installs, prints sharp at any size).
 */
export type { LogoFlourish, LogoCase, LogoConfig, LogoShape, LogoStyle, LogoType, LogoVariant };

/** Typefaces per lettering style: [name font, small-text font]. More faces = more variety. */
export const FACES: Record<LogoStyle, [string, string][]> = {
  modern: [["syne-800", "outfit-500"], ["space-grotesk-700", "outfit-500"], ["unbounded-700", "outfit-500"], ["outfit-700", "outfit-500"]],
  classic: [["dm-serif-display", "outfit-500"], ["young-serif", "outfit-500"], ["gloock", "tenor-sans"], ["playfair-700", "outfit-500"]],
  rugged: [["bebas-neue", "barlow-c-600"], ["big-shoulders-800", "barlow-c-600"], ["saira-stencil", "barlow-c-600"], ["anton", "barlow-c-600"], ["black-ops-one", "barlow-c-600"]],
  friendly: [["bricolage-800", "bricolage-600"], ["quicksand-700", "outfit-500"], ["nunito-800", "nunito-700"]],
  bold: [["barlow-c-800i", "barlow-c-600"], ["racing-sans", "barlow-c-600"], ["anton", "barlow-c-600"], ["barlow-sc-800i", "barlow-sc-600i"]],
  tech: [["space-grotesk-700", "outfit-500"], ["unbounded-700", "outfit-500"], ["sora-700", "outfit-500"], ["poppins-600", "poppins-500"]],
  luxury: [["cinzel-600", "tenor-sans"], ["bodoni-600", "tenor-sans"], ["syncopate-700", "tenor-sans"], ["cormorant-600", "tenor-sans"]],
  script: [["yellowtail", "outfit-500"], ["kaushan", "outfit-500"], ["pacifico", "outfit-500"]],
  eco: [["bricolage-800", "bricolage-600"], ["young-serif", "outfit-500"], ["bitter-800", "bitter-500"], ["quicksand-700", "outfit-500"]],
};
/** What each lettering style looks like, for the AI designer and the brief. */
export const STYLE_NOTES: Record<LogoStyle, string> = {
  modern: "characterful geometric sans: 0 Syne (distinctive, editorial), 1 Space Grotesk (quirky geometric), 2 Unbounded (wide, rounded), 3 Outfit (clean)",
  classic: "warm serif: 0 DM Serif Display (high contrast), 1 Young Serif (friendly heritage), 2 Gloock (sharp editorial), 3 Playfair",
  rugged: "industrial: 0 Bebas Neue (tall condensed caps), 1 Big Shoulders (heavy industrial), 2 Saira Stencil (stencil), 3 Anton (poster), 4 Black Ops (military stencil)",
  friendly: "warm sans: 0 Bricolage Grotesque (characterful, chunky), 1 Quicksand (rounded), 2 Nunito (soft)",
  bold: "speed: 0 Barlow Condensed heavy italic, 1 Racing Sans (sporty italic), 2 Anton (poster), 3 Barlow semi-condensed italic",
  tech: "precise sans that works lowercase: 0 Space Grotesk, 1 Unbounded (wide), 2 Sora, 3 Poppins",
  luxury: "refined: 0 Cinzel (classical Roman capitals), 1 Bodoni Moda (fashion serif), 2 Syncopate (wide caps), 3 Cormorant (elegant serif)",
  script: "hand lettering, title case only: 0 Yellowtail (retro sign script), 1 Kaushan (brush), 2 Pacifico (round script)",
  eco: "natural and approachable: 0 Bricolage Grotesque, 1 Young Serif, 2 Bitter (chunky serif), 3 Quicksand",
};
const T = (family: string, weight: number, fallback: string): { family: string; weight: number; google: string; fallback: string } => ({ family, weight, google: family, fallback });
const SANS = "Arial, Helvetica, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
export const TYPEFACES: Record<string, { family: string; weight: number; google: string; fallback: string }> = {
  "archivo-900": T("Archivo", 900, "Arial Black, Helvetica, sans-serif"),
  "archivo-800": T("Archivo", 800, SANS),
  "archivo-500": T("Archivo", 500, SANS),
  "fraunces-700": T("Fraunces", 700, SERIF),
  "fraunces-500": T("Fraunces", 500, SERIF),
  "oswald-700": T("Oswald", 700, "Impact, 'Arial Narrow', sans-serif"),
  "oswald-500": T("Oswald", 500, "'Arial Narrow', Arial, sans-serif"),
  "zilla-slab-700": T("Zilla Slab", 700, "Rockwell, Georgia, serif"),
  "zilla-slab-500": T("Zilla Slab", 500, "Rockwell, Georgia, serif"),
  "nunito-800": T("Nunito", 800, "'Trebuchet MS', Arial, sans-serif"),
  "nunito-700": T("Nunito", 700, "'Trebuchet MS', Arial, sans-serif"),
  "poppins-800": T("Poppins", 800, SANS),
  "poppins-600": T("Poppins", 600, SANS),
  "poppins-500": T("Poppins", 500, SANS),
  "sora-700": T("Sora", 700, SANS),
  "barlow-sc-800i": T("Barlow Semi Condensed", 800, "'Arial Narrow', Arial, sans-serif"),
  "barlow-sc-600i": T("Barlow Semi Condensed", 600, "'Arial Narrow', Arial, sans-serif"),
  "black-ops-one": T("Black Ops One", 400, "Impact, sans-serif"),
  "audiowide": T("Audiowide", 400, "'Arial Black', sans-serif"),
  "playfair-700": T("Playfair Display", 700, SERIF),
  "pacifico": T("Pacifico", 400, "'Brush Script MT', cursive"),
  "bitter-800": T("Bitter", 800, SERIF),
  "bitter-500": T("Bitter", 500, SERIF),
  "quicksand-700": T("Quicksand", 700, SANS),
  "syncopate-700": T("Syncopate", 700, "'Arial Black', sans-serif"),
  "syncopate-400": T("Syncopate", 400, SANS),
  "cormorant-600": T("Cormorant Garamond", 600, SERIF),
  "space-grotesk-700": T("Space Grotesk", 700, SANS),
  "unbounded-700": T("Unbounded", 700, "'Arial Black', sans-serif"),
  "syne-800": T("Syne", 800, SANS),
  "outfit-700": T("Outfit", 700, SANS),
  "outfit-500": T("Outfit", 500, SANS),
  "dm-serif-display": T("DM Serif Display", 400, SERIF),
  "young-serif": T("Young Serif", 400, SERIF),
  "gloock": T("Gloock", 400, SERIF),
  "bebas-neue": T("Bebas Neue", 400, "Impact, 'Arial Narrow', sans-serif"),
  "anton": T("Anton", 400, "Impact, sans-serif"),
  "big-shoulders-800": T("Big Shoulders Display", 800, "Impact, sans-serif"),
  "saira-stencil": T("Saira Stencil One", 400, "Impact, sans-serif"),
  "bricolage-800": T("Bricolage Grotesque", 800, SANS),
  "bricolage-600": T("Bricolage Grotesque", 600, SANS),
  "bodoni-600": T("Bodoni Moda", 600, "Didot, Georgia, serif"),
  "cinzel-600": T("Cinzel", 600, "'Trajan Pro', Georgia, serif"),
  "tenor-sans": T("Tenor Sans", 400, SANS),
  "yellowtail": T("Yellowtail", 400, "'Brush Script MT', cursive"),
  "kaushan": T("Kaushan Script", 400, "'Brush Script MT', cursive"),
  "barlow-c-800i": T("Barlow Condensed", 800, "'Arial Narrow', sans-serif"),
  "barlow-c-600": T("Barlow Condensed", 600, "'Arial Narrow', sans-serif"),
  "racing-sans": T("Racing Sans One", 400, "Impact, sans-serif"),
};
export const facesFor = (c: Pick<LogoConfig, "style" | "face">) => {
  const list = FACES[c.style] ?? FACES.modern;
  return list[Math.abs(Math.round(c.face || 0)) % list.length]!;
};
/** Letter case for the name; script lettering is never all caps. */
export function caseOf(c: Pick<LogoConfig, "case" | "upper" | "style" | "face">): LogoCase {
  const k: LogoCase = c.case ?? (c.upper ? "upper" : "title");
  const f = facesFor(c)[0];
  if (k === "upper" && (f === "pacifico" || f === "yellowtail" || f === "kaushan")) return "title";
  return k;
}
const applyCase = (s: string, k: LogoCase) => (k === "upper" ? s.toUpperCase() : k === "lower" ? s.toLowerCase() : s);
/** Letter spacing for the name (em): wide for luxury capitals, tight for lowercase. */
function trackingOf(c: LogoConfig): number {
  const f = facesFor(c)[0];
  const k = caseOf(c);
  if (f.startsWith("syncopate") || f === "tenor-sans") return 0.12;
  if (f.startsWith("cinzel")) return 0.08;
  if (f === "bebas-neue" || f === "big-shoulders-800") return 0.03;
  if (f === "yellowtail" || f === "kaushan" || f === "pacifico") return 0;
  if (c.style === "luxury" && k === "upper") return 0.14;
  if (k === "upper") return 0.02;
  if (k === "lower") return -0.02;
  return -0.01;
}

const cache = new Map<string, Font>();
export function font(id: string): Font {
  let f = cache.get(id);
  if (!f) {
    const buf = readFileSync(join(process.cwd(), "assets", "fonts", `${id}.ttf`));
    f = parseFont(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    cache.set(id, f);
  }
  return f;
}

/** Text as an SVG path, with optional letter-spacing (em). Returns the path and its width. */
export function text(fontId: string, s: string, x: number, baseline: number, size: number, tracking = 0): { d: string; width: number } {
  const f = font(fontId);
  const glyphs = f.stringToGlyphs(s);
  const scale = size / f.unitsPerEm;
  let cx = x;
  let d = "";
  glyphs.forEach((g, i) => {
    d += g.getPath(cx, baseline, size).toPathData(2);
    cx += (g.advanceWidth ?? 0) * scale;
    if (i < glyphs.length - 1) cx += f.getKerningValue(g, glyphs[i + 1]!) * scale + tracking * size;
  });
  return { d, width: cx - x };
}
export const measure = (fontId: string, s: string, size: number, tracking = 0) => text(fontId, s, 0, 0, size, tracking).width;
/** Cap height in px for a font size. */
export const xHeight = (fontId: string, size: number) => {
  const f = font(fontId);
  const os2 = (f.tables as { os2?: { sxHeight?: number } }).os2;
  return ((os2?.sxHeight || f.unitsPerEm * 0.5) / f.unitsPerEm) * size;
};
export const capHeight = (fontId: string, size: number) => {
  const f = font(fontId);
  const os2 = (f.tables as { os2?: { sCapHeight?: number } }).os2;
  return ((os2?.sCapHeight || f.unitsPerEm * 0.7) / f.unitsPerEm) * size;
};

function shapePath(shape: LogoShape, x: number, y: number, s: number): string {
  if (shape === "circle") return `M${x + s / 2} ${y}a${s / 2} ${s / 2} 0 1 0 0.01 0Z`;
  if (shape === "rounded") {
    const r = s * 0.24;
    return `M${x + r} ${y}h${s - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${s - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${s - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${s - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}Z`;
  }
  if (shape === "hex") {
    const h = s / 2, w = s * 0.433;
    const cx = x + s / 2, cy = y + s / 2;
    return `M${cx} ${cy - h}L${cx + w} ${cy - h / 2}L${cx + w} ${cy + h / 2}L${cx} ${cy + h}L${cx - w} ${cy + h / 2}L${cx - w} ${cy - h / 2}Z`;
  }
  // shield
  return `M${x + s / 2} ${y}L${x + s * 0.94} ${y + s * 0.16}V${y + s * 0.5}C${x + s * 0.94} ${y + s * 0.78} ${x + s * 0.74} ${y + s * 0.94} ${x + s / 2} ${y + s}C${x + s * 0.26} ${y + s * 0.94} ${x + s * 0.06} ${y + s * 0.78} ${x + s * 0.06} ${y + s * 0.5}V${y + s * 0.16}Z`;
}

/** The mark's picture: the AI's custom symbol when there is one, otherwise the line icon. */
function picture(c: LogoConfig, x: number, y: number, s: number, color: string, onShape: boolean): string {
  if (c.symbol) {
    const colors = onShape
      ? { primary: color, accent: color, ink: color, white: c.primary }
      : { primary: color, accent: c.accent, ink: c.ink, white: "#FFFFFF" };
    return symbolAt(c.symbol, x, y, s, colors);
  }
  return iconMark(c.icon, x, y, s, color);
}

function iconMark(icon: IconId, x: number, y: number, s: number, color: string): string {
  const k = s / 24;
  return `<path d="${ICONS[icon]}" transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function initials(name: string): string {
  const words = mainName(name).split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
  const ini = words.length > 1 ? words[0]![0]! + words[1]![0]! : (words[0] ?? "S").slice(0, 1);
  return ini.toUpperCase();
}

const DESCRIPTOR = /\b(painting|roof(ing|ers?)|general|plumbing|electric(al)?|heating|cooling|air|hvac|landscap(e|ing|es)|lawn|tree|fenc(e|es|ing)|decks?|garage|doors?|floor(s|ing)?|clean(ing|ers)?|carpet|pest|control|junk|hauling|removal|pressure|washing|handyman|home|repairs?|remodel(ing)?|construction|services?|solutions|co\.?|company|contractors?|pros?)\b/i;
/** "Brushline Painting Co." → main "Brushline", sub "Painting Co.". Strips LLC/Inc. */
export function splitName(name: string): { main: string; sub: string | null } {
  const clean = name.replace(/,?\s+(llc\.?|l\.l\.c\.?|inc\.?|corp\.?|ltd\.?)$/i, "").trim();
  const words = clean.split(/\s+/);
  const filler = /^(&|and|of|the|co\.?|llc)$/i;
  // Split where every remaining word is a trade word ("Painting Co."), never leaving just "The".
  for (let i = 1; i < words.length; i++) {
    const rest = words.slice(i);
    const main = words.slice(0, i).join(" ");
    if (/^(the|a|an)$/i.test(main) || filler.test(words[i - 1]!)) continue;
    if (DESCRIPTOR.test(rest[0]!) && rest.every((w) => DESCRIPTOR.test(w) || filler.test(w))) return { main, sub: rest.join(" ") };
  }
  return { main: clean, sub: null };
}
const mainName = (name: string) => splitName(name).main;

interface Palette { mark: string; markGlyph: string; name: string; sub: string; accent: string }
function palette(c: LogoConfig, v: LogoVariant): Palette {
  if (v === "mono-black") return { mark: "#111111", markGlyph: "#FFFFFF", name: "#111111", sub: "#111111", accent: "#111111" };
  if (v === "mono-white") return { mark: "#FFFFFF", markGlyph: "#111111", name: "#FFFFFF", sub: "#FFFFFF", accent: "#FFFFFF" };
  if (v === "dark") return { mark: c.primary, markGlyph: "#FFFFFF", name: "#FFFFFF", sub: c.accent, accent: c.accent };
  return { mark: c.primary, markGlyph: "#FFFFFF", name: c.ink, sub: c.primary, accent: c.accent };
}

export interface Drawn { svg: string; width: number; height: number }
const wrap = (w: number, h: number, body: string, bg?: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ""}${body}</svg>`;

/** The mark alone: icon (or initials) in its shape. */
function mark(c: LogoConfig, p: Palette, x: number, y: number, s: number, letters: boolean): string {
  if (c.integrate === "free") {
    // No container: the icon (or initials) in the main color, sized to sit with the lettering.
    if (letters) {
      const [nameFont] = facesFor(c);
      const ini = caseOf(c) === "lower" ? initials(c.name).toLowerCase() : initials(c.name);
      const size = s * (ini.length > 1 ? 0.78 : 0.95);
      const w = measure(nameFont, ini, size);
      return `<path d="${text(nameFont, ini, x + s / 2 - w / 2, y + s / 2 + capHeight(nameFont, size) / 2, size).d}" fill="${p.mark}"/>`;
    }
    if (c.symbol) return picture(c, x, y, s, p.mark, false);
    return `<path d="${ICONS[c.icon]}" transform="translate(${x} ${y}) scale(${s / 24})" fill="none" stroke="${p.mark}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  let out = `<path d="${shapePath(c.shape, x, y, s)}" fill="${p.mark}"/>`;
  if (letters) {
    const [nameFont] = facesFor(c);
    const ini = caseOf(c) === "lower" ? initials(c.name).toLowerCase() : initials(c.name);
    const size = s * (ini.length > 1 ? 0.46 : 0.56);
    const w = measure(nameFont, ini, size);
    const ch = capHeight(nameFont, size);
    const cy = y + s * (c.shape === "shield" ? 0.48 : 0.5);
    out += `<path d="${text(nameFont, ini, x + s / 2 - w / 2, cy + ch / 2, size).d}" fill="${p.markGlyph}"/>`;
  } else {
    const is = s * (c.shape === "shield" ? 0.5 : 0.56);
    out += picture(c, x + (s - is) / 2, y + (s - is) / 2 - (c.shape === "shield" ? s * 0.03 : 0), is, p.markGlyph, true);
  }
  return out;
}

/** Splits a long name into two balanced lines ("The Landscape" / "Addict"); short names stay on one. */
function nameLines(main: string): string[] {
  const words = main.split(/\s+/);
  if (main.length <= 14 || words.length < 2) return [main];
  let best = 1, diff = Infinity;
  for (let k = 1; k < words.length; k++) {
    const d = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
    if (d < diff) { diff = d; best = k; }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

/** Name block (main name on one or two lines, optional sub line). Returns paths and size. */
function nameBlock(c: LogoConfig, p: Palette, x: number, top: number, size: number, align: "left" | "center", centerX = 0) {
  const [nameFont, smallFont] = facesFor(c);
  const { main, sub: fromName } = splitName(c.name);
  const sub = c.sub ?? fromName;
  const tr = trackingOf(c);
  const lines = nameLines(applyCase(main, caseOf(c)));
  const ch = capHeight(nameFont, size);
  const gap = size * (caseOf(c) === "upper" ? 0.92 : 1.02);
  const widths = lines.map((l) => measure(nameFont, l, size, tr));
  const mw = Math.max(...widths);
  const subText = sub ? (caseOf(c) === "lower" ? sub.toLowerCase() : sub.toUpperCase()) : "";
  const subSize = size * 0.3;
  const sw = sub ? measure(smallFont, subText, subSize, 0.22) : 0;
  const width = Math.max(mw, sw);
  let out = "";
  // Integrated mark: the icon takes the place of the first "o" in the name.
  let swapped = c.integrate !== "swap";
  lines.forEach((l, i) => {
    const lx = align === "center" ? centerX - widths[i]! / 2 : x;
    const base = top + ch + i * gap;
    const at = swapped ? -1 : l.search(/[oO0]/);
    if (at < 0) {
      out += `<path d="${text(nameFont, l, lx, base, size, tr).d}" fill="${p.name}"/>`;
      return;
    }
    swapped = true;
    const before = l.slice(0, at), ch0 = l[at]!, after = l.slice(at + 1);
    const bw = before ? measure(nameFont, before + ch0, size, tr) - measure(nameFont, ch0, size, 0) : 0;
    const ow = measure(nameFont, ch0, size, 0);
    if (before) out += `<path d="${text(nameFont, before, lx, base, size, tr).d}" fill="${p.name}"/>`;
    const lower = ch0 === "o";
    const d = (lower ? xHeight(nameFont, size) : ch) * 1.02;
    const cx = lx + bw + ow / 2, cy = base - (lower ? xHeight(nameFont, size) : ch) / 2;
    out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(d / 2).toFixed(1)}" fill="${p.mark}"/>`;
    const is = d * 0.62;
    out += picture(c, cx - is / 2, cy - is / 2, is, p.markGlyph, true);
    if (after) out += `<path d="${text(nameFont, after, lx + bw + ow + tr * size, base, size, tr).d}" fill="${p.name}"/>`;
  });
  const last = top + ch + (lines.length - 1) * gap;
  let h = last - top;
  if (sub) {
    const sx = align === "center" ? centerX - sw / 2 : x;
    const sy = last + subSize * 1.15 + capHeight(smallFont, subSize);
    out += `<path d="${text(smallFont, subText, sx, sy, subSize, 0.22).d}" fill="${p.sub}"/>`;
    h = sy - top;
  }
  return { out, width, height: h, cap: ch };
}

/** Flourish drawn under (swoosh, bar) or over (roofline, peaks) a name block at (x, top) with width w. */
function flourish(kind: LogoFlourish | undefined, x: number, top: number, w: number, h: number, color: string): { svg: string; above: number; below: number } {
  if (!kind || kind === "none") return { svg: "", above: 0, below: 0 };
  if (kind === "bar") return { svg: `<rect x="${x}" y="${top + h + 22}" width="${Math.min(120, w * 0.3)}" height="10" rx="5" fill="${color}"/>`, above: 0, below: 32 };
  if (kind === "swoosh") {
    const y = top + h + 14, x1 = x + w * 0.06, x2 = x + w * 0.9;
    const d = `M${x1} ${y}Q${(x1 + x2) / 2} ${y + 34} ${x2} ${y + 2}Q${(x1 + x2) / 2} ${y + 22} ${x1} ${y}Z`;
    return { svg: `<path d="${d}" fill="${color}"/>`, above: 0, below: 40 };
  }
  if (kind === "roofline") {
    const peakX = x + w * 0.5, y0 = top - 12, rise = Math.min(46, w * 0.12);
    return { svg: `<path d="M${x + w * 0.18} ${y0}L${peakX} ${y0 - rise}L${x + w * 0.82} ${y0}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`, above: rise + 22, below: 0 };
  }
  // peaks: a mountain range
  const y0 = top - 10, ph = Math.min(60, w * 0.16), pw = Math.min(w * 0.7, 360), sx = x + (w - pw) / 2;
  const d = `M${sx} ${y0}L${sx + pw * 0.22} ${y0 - ph * 0.55}L${sx + pw * 0.34} ${y0 - ph * 0.3}L${sx + pw * 0.55} ${y0 - ph}L${sx + pw * 0.72} ${y0 - ph * 0.45}L${sx + pw * 0.82} ${y0 - ph * 0.62}L${sx + pw} ${y0}Z`;
  return { svg: `<path d="${d}" fill="${color}"/>`, above: ph + 18, below: 0 };
}

/** Text set along an arc (center cx, cy, radius r), reading left to right on the top or bottom. */
function arcText(fontId: string, s: string, cx: number, cy: number, r: number, size: number, tracking: number, color: string, bottom = false): string {
  const f = font(fontId);
  const glyphs = f.stringToGlyphs(s);
  const scale = size / f.unitsPerEm;
  const widths = glyphs.map((g, i) => (g.advanceWidth ?? 0) * scale + (i < glyphs.length - 1 ? tracking * size : 0));
  const total = widths.reduce((a, b) => a + b, 0);
  const ch = capHeight(fontId, size);
  let out = "";
  let pos = -total / 2;
  glyphs.forEach((g, i) => {
    const mid = pos + widths[i]! / 2;
    const ang = bottom ? Math.PI / 2 - mid / r : -Math.PI / 2 + mid / r;
    const px = cx + r * Math.cos(ang), py = cy + r * Math.sin(ang);
    const deg = (ang * 180) / Math.PI + (bottom ? -90 : 90);
    const gw = (g.advanceWidth ?? 0) * scale;
    const d = g.getPath(-gw / 2, ch / 2, size).toPathData(2);
    out += `<path d="${d}" transform="translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${deg.toFixed(2)})" fill="${color}"/>`;
    pos += widths[i]!;
  });
  return out;
}

export function drawLogo(c: LogoConfig, v: LogoVariant = "primary"): Drawn {
  if (c.type !== "combination" && c.type !== "wordmark" && c.integrate === "swap") c = { ...c, integrate: undefined };
  const p = palette(c, v);
  const pad = 24;
  if (v === "icon") {
    const s = 256;
    return { svg: wrap(s, s, mark(c, palette(c, "primary"), 0, 0, s, c.type === "lettermark" || c.type === "wordmark" || c.type === "boxed")), width: s, height: s };
  }
  const [nameFont, smallFont] = facesFor(c);

  // Integrated combination: the icon lives inside the name, so it's drawn like a wordmark.
  if (c.type === "combination" && c.integrate === "swap") {
    if (/[oO0]/.test(splitName(c.name).main)) return drawLogo({ ...c, type: "wordmark", flourish: c.flourish === "bar" || c.flourish === "swoosh" ? "none" : c.flourish ?? "none" }, v);
    return drawLogo({ ...c, integrate: "free" }, v);
  }
  if (c.type === "wordmark" && c.integrate !== "swap" && c.integrate) c = { ...c, integrate: undefined };

  if (c.type === "wordmark") {
    const probe = nameBlock(c, p, 0, 0, 96, "left");
    const fl0 = flourish(c.flourish ?? "bar", 0, 0, probe.width, probe.height, p.accent);
    const top = pad + fl0.above;
    const nb = nameBlock(c, p, pad, top, 96, "left");
    const fl = flourish(c.flourish ?? "bar", pad, top, nb.width, nb.height, p.accent);
    const W = nb.width + pad * 2, H = top + nb.height + fl.below + pad;
    return { svg: wrap(W, H, fl.svg + nb.out), width: W, height: H };
  }

  if (c.type === "boxed") {
    // Name knocked out of a solid block, optional peaks or roofline inside the top.
    const probe = nameBlock({ ...c, sub: c.sub ?? splitName(c.name).sub ?? "" }, p, 0, 0, 92, "left");
    const inner = 44;
    const fl0 = flourish(c.flourish && c.flourish !== "bar" && c.flourish !== "swoosh" ? c.flourish : "none", 0, 0, probe.width, probe.height, "#000");
    const W = probe.width + inner * 2, H = probe.height + inner * 2 + fl0.above;
    const knock = v === "mono-white" ? "#111111" : "#FFFFFF";
    const block = v === "mono-white" ? "#FFFFFF" : v === "mono-black" ? "#111111" : c.primary;
    const kp: Palette = { ...p, name: knock, sub: v === "primary" || v === "dark" ? c.accent : knock };
    const nb = nameBlock(c, kp, inner, inner + fl0.above, 92, "left");
    const fl = flourish(c.flourish && c.flourish !== "bar" && c.flourish !== "swoosh" ? c.flourish : "none", inner, inner + fl0.above, nb.width, nb.height, v === "primary" || v === "dark" ? c.accent : knock);
    const body = `<rect width="${W}" height="${H}" rx="${c.shape === "rounded" ? 18 : 0}" fill="${block}"/>` + fl.svg + nb.out;
    return { svg: wrap(W, H, body), width: W, height: H };
  }

  if (c.type === "emblem" && c.ring) {
    // Round seal: name curved around the top of a ring, second line around the bottom, icon or initials in the middle.
    const W = 460, cx = W / 2, cy = W / 2, R = W / 2 - 6, band = 64;
    const { main, sub: fromName } = splitName(c.name);
    const top = main.toUpperCase();
    const bottom = (c.sub ?? fromName ?? "").toUpperCase();
    const rText = R - band / 2;
    let size = 50;
    const tr = 0.08;
    while (measure(nameFont, top, size, tr) > Math.PI * rText * 0.92 && size > 16) size -= 1;
    let body = `<path d="M${cx - R} ${cy}a${R} ${R} 0 1 0 ${R * 2} 0a${R} ${R} 0 1 0 ${-R * 2} 0ZM${cx - R + band} ${cy}a${R - band} ${R - band} 0 1 1 ${(R - band) * 2} 0a${R - band} ${R - band} 0 1 1 ${-(R - band) * 2} 0Z" fill="${p.mark}" fill-rule="evenodd"/>`;
    body += `<circle cx="${cx}" cy="${cy}" r="${R - band - 8}" fill="none" stroke="${p.mark}" stroke-width="3"/>`;
    const ringText = v === "mono-white" ? "#111111" : "#FFFFFF";
    body += arcText(nameFont, top, cx, cy, rText, size, tr, ringText);
    if (bottom) {
      let bs = Math.min(size * 0.75, 28);
      while (measure(smallFont, bottom, bs, 0.18) > Math.PI * rText * 0.7 && bs > 12) bs -= 1;
      body += arcText(smallFont, bottom, cx, cy, rText, bs, 0.18, ringText, true);
    }
    // stars at the sides
    for (const side of [-1, 1]) body += `<circle cx="${cx + side * rText}" cy="${cy}" r="7" fill="${v === "primary" ? c.accent : ringText}"/>`;
    const is = 160;
    if (c.shape === "hex" || c.shape === "rounded") {
      const ini = initials(c.name);
      const isz = 110;
      const w = measure(nameFont, ini, isz);
      body += `<path d="${text(nameFont, ini, cx - w / 2, cy + capHeight(nameFont, isz) / 2, isz).d}" fill="${p.mark}"/>`;
    } else {
      body += picture(c, cx - is / 2, cy - is / 2, is, p.mark, false);
    }
    return { svg: wrap(W, W, body), width: W, height: W };
  }

  if (c.type === "emblem") {
    const shape: LogoShape = c.shape === "shield" ? "shield" : c.shape === "hex" ? "hex" : "circle";
    const W = 440, H = 440;
    const [nameFont, smallFont] = facesFor(c);
    const { main, sub: fromName } = splitName(c.name);
    const sub = (c.sub ?? fromName ?? "").toUpperCase();
    // Up to two lines, split near the middle.
    const words = main.toUpperCase().split(/\s+/);
    let lines = [words.join(" ")];
    if (words.length > 1) {
      let best = 1, diff = Infinity;
      for (let k = 1; k < words.length; k++) {
        const d = Math.abs(words.slice(0, k).join(" ").length - words.slice(k).join(" ").length);
        if (d < diff) { diff = d; best = k; }
      }
      const two = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
      if (lines[0]!.length > 9) lines = two;
    }
    const maxW = W * (shape === "shield" ? 0.62 : 0.66);
    let size = 92;
    while (Math.max(...lines.map((l) => measure(nameFont, l, size, 0.03))) > maxW && size > 20) size -= 2;
    const ch = capHeight(nameFont, size);
    let body = `<path d="${shapePath(shape, 8, 8, W - 16)}" fill="${v === "primary" ? "#FFFFFF" : "none"}" stroke="${p.mark}" stroke-width="14"/>`;
    body += `<path d="${shapePath(shape, 30, 30, W - 60)}" fill="none" stroke="${p.mark}" stroke-width="3"/>`;
    const is = 84;
    const blockH = is + 22 + lines.length * ch + (lines.length - 1) * ch * 0.35 + (sub ? 22 + 40 : 0);
    let y = (H - blockH) / 2 - (shape === "shield" ? 14 : 0);
    body += picture(c, W / 2 - is / 2, y, is, p.mark, false);
    y += is + 22;
    for (const l of lines) {
      y += ch;
      body += `<path d="${text(nameFont, l, W / 2 - measure(nameFont, l, size, 0.03) / 2, y, size, 0.03).d}" fill="${p.name}"/>`;
      y += ch * 0.35;
    }
    if (sub) {
      let ss = 22;
      while (measure(smallFont, sub, ss, 0.22) > W * 0.5 && ss > 11) ss -= 1;
      const sw = measure(smallFont, sub, ss, 0.22);
      const by = y - ch * 0.35 + 22;
      body += `<rect x="${W / 2 - sw / 2 - 16}" y="${by}" width="${sw + 32}" height="40" rx="5" fill="${p.accent}"/>`;
      body += `<path d="${text(smallFont, sub, W / 2 - sw / 2, by + 20 + capHeight(smallFont, ss) / 2, ss, 0.22).d}" fill="${v === "mono-white" ? "#111111" : "#FFFFFF"}"/>`;
    }
    return { svg: wrap(W, H, body), width: W, height: H };
  }
  const letters = c.type === "lettermark";
  if (c.layout === "stacked") {
    const s = 150;
    const nbProbe = nameBlock(c, p, 0, 0, 72, "center", 0);
    const W = Math.max(s, nbProbe.width) + pad * 2;
    const nb = nameBlock(c, p, 0, pad + s + 26, 72, "center", W / 2);
    const fl = flourish(c.flourish === "swoosh" || c.flourish === "bar" ? c.flourish : "none", W / 2 - nb.width / 2, pad + s + 26, nb.width, nb.height, p.accent);
    const body = mark(c, p, W / 2 - s / 2, pad, s, letters) + nb.out + fl.svg;
    const H = pad + s + 26 + nb.height + fl.below + pad;
    return { svg: wrap(W, H, body), width: W, height: H };
  }
  const size = 80;
  const probe = nameBlock(c, p, 0, 0, size, "left");
  const s = Math.max(probe.height + 26, probe.cap * 1.9);
  const fk = c.flourish === "swoosh" || c.flourish === "bar" ? c.flourish : "none";
  const below = flourish(fk, 0, 0, probe.width, probe.height, p.accent).below;
  const markRight = c.layout === "right";
  const nameX = markRight ? pad : pad + s + 28;
  const top = pad + (s - probe.height - below) / 2;
  const nb = nameBlock(c, p, nameX, top, size, "left");
  const fl = flourish(fk, nameX, top, nb.width, nb.height, p.accent);
  const markX = markRight ? pad + nb.width + 24 : pad;
  const W = pad + s + 28 + nb.width + pad - (markRight ? 4 : 0);
  const H = pad * 2 + s;
  return { svg: wrap(W, H, mark(c, p, markX, pad, s, letters) + nb.out + fl.svg), width: W, height: H };
}

/** Logo on a colored background (for previews and templates). */
export function onBackground(d: Drawn, bg: string, padding = 40): Drawn {
  const W = d.width + padding * 2, H = d.height + padding * 2;
  const inner = d.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return { svg: wrap(W, H, `<g transform="translate(${padding} ${padding})">${inner}</g>`, bg), width: W, height: H };
}
