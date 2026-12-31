import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseFont, type Font } from "opentype.js";
import { ICONS, type IconId } from "./icons";
import type { LogoConfig, LogoShape, LogoStyle, LogoType, LogoVariant } from "./types";

/**
 * Draws logos as SVG. All text is turned into outlines with the bundled open-license fonts, so the
 * files look the same everywhere (no font installs, prints sharp at any size).
 */
export type { LogoConfig, LogoShape, LogoStyle, LogoType, LogoVariant };

const FACES: Record<LogoStyle, [string, string][]> = {
  // [name font, small-text font]
  modern: [["archivo-900", "archivo-500"], ["archivo-800", "archivo-500"]],
  classic: [["fraunces-700", "archivo-500"], ["fraunces-500", "fraunces-500"]],
  rugged: [["oswald-700", "oswald-500"], ["zilla-slab-700", "zilla-slab-500"]],
  friendly: [["nunito-800", "nunito-700"], ["archivo-800", "nunito-700"]],
};
export const TYPEFACES: Record<string, { family: string; weight: number; google: string; fallback: string }> = {
  "archivo-900": { family: "Archivo", weight: 900, google: "Archivo", fallback: "Arial Black, Helvetica, sans-serif" },
  "archivo-800": { family: "Archivo", weight: 800, google: "Archivo", fallback: "Arial, Helvetica, sans-serif" },
  "archivo-500": { family: "Archivo", weight: 500, google: "Archivo", fallback: "Arial, Helvetica, sans-serif" },
  "fraunces-700": { family: "Fraunces", weight: 700, google: "Fraunces", fallback: "Georgia, 'Times New Roman', serif" },
  "fraunces-500": { family: "Fraunces", weight: 500, google: "Fraunces", fallback: "Georgia, 'Times New Roman', serif" },
  "oswald-700": { family: "Oswald", weight: 700, google: "Oswald", fallback: "Impact, 'Arial Narrow', sans-serif" },
  "oswald-500": { family: "Oswald", weight: 500, google: "Oswald", fallback: "'Arial Narrow', Arial, sans-serif" },
  "zilla-slab-700": { family: "Zilla Slab", weight: 700, google: "Zilla Slab", fallback: "Rockwell, Georgia, serif" },
  "zilla-slab-500": { family: "Zilla Slab", weight: 500, google: "Zilla Slab", fallback: "Rockwell, Georgia, serif" },
  "nunito-800": { family: "Nunito", weight: 800, google: "Nunito", fallback: "'Trebuchet MS', Arial, sans-serif" },
  "nunito-700": { family: "Nunito", weight: 700, google: "Nunito", fallback: "'Trebuchet MS', Arial, sans-serif" },
};
export const facesFor = (c: Pick<LogoConfig, "style" | "face">) => FACES[c.style][c.face];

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
  let out = `<path d="${shapePath(c.shape, x, y, s)}" fill="${p.mark}"/>`;
  if (letters) {
    const [nameFont] = facesFor(c);
    const ini = initials(c.name);
    const size = s * (ini.length > 1 ? 0.46 : 0.56);
    const w = measure(nameFont, ini, size);
    const ch = capHeight(nameFont, size);
    const cy = y + s * (c.shape === "shield" ? 0.48 : 0.5);
    out += `<path d="${text(nameFont, ini, x + s / 2 - w / 2, cy + ch / 2, size).d}" fill="${p.markGlyph}"/>`;
  } else {
    const is = s * (c.shape === "shield" ? 0.5 : 0.56);
    out += iconMark(c.icon, x + (s - is) / 2, y + (s - is) / 2 - (c.shape === "shield" ? s * 0.03 : 0), is, p.markGlyph);
  }
  return out;
}

/** Name block (main name, optional sub line). Returns paths and size. */
function nameBlock(c: LogoConfig, p: Palette, x: number, top: number, size: number, align: "left" | "center", centerX = 0) {
  const [nameFont, smallFont] = facesFor(c);
  const { main, sub: fromName } = splitName(c.name);
  const sub = c.sub ?? fromName;
  const mainText = c.upper ? main.toUpperCase() : main;
  const ch = capHeight(nameFont, size);
  const mw = measure(nameFont, mainText, size, c.upper ? 0.02 : -0.01);
  const subText = sub ? sub.toUpperCase() : "";
  const subSize = size * 0.3;
  const sw = sub ? measure(smallFont, subText, subSize, 0.22) : 0;
  const width = Math.max(mw, sw);
  const mx = align === "center" ? centerX - mw / 2 : x;
  let out = `<path d="${text(nameFont, mainText, mx, top + ch, size, c.upper ? 0.02 : -0.01).d}" fill="${p.name}"/>`;
  let h = ch;
  if (sub) {
    const sx = align === "center" ? centerX - sw / 2 : x;
    const sy = top + ch + subSize * 1.15 + capHeight(smallFont, subSize);
    out += `<path d="${text(smallFont, subText, sx, sy, subSize, 0.22).d}" fill="${p.sub}"/>`;
    h = sy - top;
  }
  return { out, width, height: h, cap: ch };
}

export function drawLogo(c: LogoConfig, v: LogoVariant = "primary"): Drawn {
  const p = palette(c, v);
  const pad = 24;
  if (v === "icon") {
    const s = 256;
    return { svg: wrap(s, s, mark(c, palette(c, "primary"), 0, 0, s, c.type === "lettermark" || c.type === "wordmark")), width: s, height: s };
  }
  if (c.type === "wordmark") {
    const nb = nameBlock(c, p, pad, pad, 96, "left");
    const barY = pad + nb.height + 22;
    const body = nb.out + `<rect x="${pad}" y="${barY}" width="${Math.min(120, nb.width * 0.3)}" height="10" rx="5" fill="${p.accent}"/>`;
    return { svg: wrap(nb.width + pad * 2, barY + 10 + pad, body), width: nb.width + pad * 2, height: barY + 10 + pad };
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
    const maxW = W * (shape === "shield" ? 0.56 : 0.6);
    let size = 84;
    while (Math.max(...lines.map((l) => measure(nameFont, l, size, 0.03))) > maxW && size > 20) size -= 2;
    const ch = capHeight(nameFont, size);
    let body = `<path d="${shapePath(shape, 8, 8, W - 16)}" fill="${v === "primary" ? "#FFFFFF" : "none"}" stroke="${p.mark}" stroke-width="14"/>`;
    body += `<path d="${shapePath(shape, 30, 30, W - 60)}" fill="none" stroke="${p.mark}" stroke-width="3"/>`;
    const is = 100;
    const blockH = is + 22 + lines.length * ch + (lines.length - 1) * ch * 0.35 + (sub ? 22 + 40 : 0);
    let y = (H - blockH) / 2 - (shape === "shield" ? 14 : 0);
    body += iconMark(c.icon, W / 2 - is / 2, y, is, p.mark);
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
    const body = mark(c, p, W / 2 - s / 2, pad, s, letters) + nb.out;
    const H = pad + s + 26 + nb.height + pad;
    return { svg: wrap(W, H, body), width: W, height: H };
  }
  const size = 80;
  const probe = nameBlock(c, p, 0, 0, size, "left");
  const s = Math.max(probe.height + 26, probe.cap * 1.9);
  const top = pad + (s - probe.height) / 2;
  const nb = nameBlock(c, p, pad + s + 28, top, size, "left");
  const W = pad + s + 28 + nb.width + pad;
  const H = pad * 2 + s;
  return { svg: wrap(W, H, mark(c, p, pad, pad, s, letters) + nb.out), width: W, height: H };
}

/** Logo on a colored background (for previews and templates). */
export function onBackground(d: Drawn, bg: string, padding = 40): Drawn {
  const W = d.width + padding * 2, H = d.height + padding * 2;
  const inner = d.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return { svg: wrap(W, H, `<g transform="translate(${padding} ${padding})">${inner}</g>`, bg), width: W, height: H };
}
