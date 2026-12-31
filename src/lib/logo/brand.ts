import "server-only";
import { ICONS, TRADE_ICONS, type IconId } from "./icons";
import { TYPEFACES, facesFor } from "./draw";
import type { BrandVoice, LogoConfig } from "./types";

/** Everything a brand kit is built from: the logo, the business's public facts and its voice. */
export interface BrandSource {
  slug: string;
  name: string;
  industry: string;
  trade: string;
  city?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  contactName?: string;
  contactTitle?: string;
  config: LogoConfig;
  voice: BrandVoice;
  photos: { src: string; alt: string; stock: boolean }[];
  /** A made-up business shown as an example. */
  sample?: boolean;
}

// ---------- Color ----------
const hexRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const rgbHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
/** Mixes a color toward white (amount 0–1). */
export const tint = (hex: string, amount: number) => {
  const [r, g, b] = hexRgb(hex);
  return rgbHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
};
/** Simple CMYK conversion, a starting point for print. Printers should proof against the HEX. */
export function cmyk(hex: string): string {
  const [r, g, b] = hexRgb(hex).map((v) => v / 255) as [number, number, number];
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return "C0 M0 Y0 K100";
  const c = (1 - r - k) / (1 - k), m = (1 - g - k) / (1 - k), y = (1 - b - k) / (1 - k);
  return `C${Math.round(c * 100)} M${Math.round(m * 100)} Y${Math.round(y * 100)} K${Math.round(k * 100)}`;
}
const lum = (hex: string) => {
  const [r, g, b] = hexRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number];
  return Math.round(((x + 0.05) / (y + 0.05)) * 10) / 10;
};

export interface KitColor { name: string; hex: string; rgb: string; cmyk: string; use: string }
export function kitColors(c: LogoConfig): KitColor[] {
  const list: [string, string, string][] = [
    ["Primary", c.primary, "Logo mark, buttons, headings on light backgrounds, truck and sign panels."],
    ["Accent", c.accent, "Small highlights only: underlines, badges, one button per page at most."],
    ["Ink", c.ink, "Body text and dark backgrounds."],
    ["Mist", tint(c.primary, 0.92), "Light background for sections and cards."],
    ["White", "#FFFFFF", "Main background. Lets the logo breathe."],
  ];
  return list.map(([name, hex, use]) => ({ name, hex: hex.toUpperCase(), rgb: hexRgb(hex).join(", "), cmyk: cmyk(hex), use }));
}

export interface Pairing { text: string; textName: string; bg: string; bgName: string; ratio: number; ok: "all" | "large" | "no" }
/** Text and background pairs with their contrast (WCAG: 4.5 for body text, 3 for large headings). */
export function pairings(c: LogoConfig): Pairing[] {
  const cols = kitColors(c);
  const out: Pairing[] = [];
  for (const bg of cols) for (const tx of cols) {
    if (bg.hex === tx.hex) continue;
    const ratio = contrast(bg.hex, tx.hex);
    out.push({ text: tx.hex, textName: tx.name, bg: bg.hex, bgName: bg.name, ratio, ok: ratio >= 4.5 ? "all" : ratio >= 3 ? "large" : "no" });
  }
  // Best pairs first, then two to avoid.
  const good = out.filter((p) => p.ok !== "no").sort((a, b) => b.ratio - a.ratio);
  const seen = new Set<string>();
  const approved = good.filter((p) => {
    const k = [p.textName, p.bgName].sort().join();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 6);
  const avoid = out.filter((p) => p.ok === "no").sort((a, b) => a.ratio - b.ratio).slice(0, 2);
  return [...approved, ...avoid];
}

// ---------- Type ----------
export interface KitType { role: string; family: string; weight: number; size: string; lineHeight: string; sample: string; fontId: string; transform?: "uppercase" }
export function kitTypography(c: LogoConfig) {
  const [nameFont, smallFont] = facesFor(c);
  const head = TYPEFACES[nameFont]!;
  const small = TYPEFACES[smallFont]!;
  // Body text in a plain, readable face of the same family set.
  const bodyId = c.style === "classic" ? "archivo-500" : smallFont;
  const body = TYPEFACES[bodyId]!;
  const hierarchy: KitType[] = [
    { role: "Headline", family: head.family, weight: head.weight, size: "40–56 px", lineHeight: "1.1", sample: "Done right, on time", fontId: nameFont },
    { role: "Subheading", family: head.family, weight: Math.min(head.weight, 700), size: "24–28 px", lineHeight: "1.2", sample: "Free estimates", fontId: nameFont },
    { role: "Body", family: body.family, weight: 400, size: "16–18 px", lineHeight: "1.6", sample: "We'll walk the job with you and give you a clear price before we start.", fontId: bodyId },
    { role: "Caption and labels", family: small.family, weight: small.weight, size: "12–13 px", lineHeight: "1.4", sample: "Licensed · Serving your area", fontId: smallFont, transform: "uppercase" },
  ];
  const families = [...new Set([head.family, body.family, small.family])];
  return {
    headline: head,
    body,
    small,
    hierarchy,
    families,
    google: `https://fonts.google.com/share?selection.family=${families.map((f) => encodeURIComponent(f)).join("%7C")}`,
    fallbacks: [
      { family: head.family, stack: head.fallback, use: "Headlines" },
      { family: body.family, stack: body.fallback, use: "Body text" },
    ],
  };
}

// ---------- Rules, media notes, FAQ ----------
export function logoRules(c: LogoConfig) {
  return {
    minimum: [
      c.type === "emblem" ? "Full logo: at least 1 inch (96 px) wide." : "Full logo: at least 1.5 inches (160 px) wide.",
      "Icon only: at least 0.4 inch (32 px).",
      "Below those sizes, use the icon on its own.",
    ],
    clearSpace: "Keep empty space around the logo equal to the height of the first capital letter of the name, on every side. Nothing else (text, photos, edges of a page or sign) goes inside that space.",
    versions: [
      { id: "primary", name: "Primary", use: "Light backgrounds. Your first choice." },
      { id: "dark", name: "For dark backgrounds", use: "On your Ink color, dark photos, or a dark truck." },
      { id: "icon", name: "Icon only", use: "Social profile photos, the browser tab, stamps, small spaces." },
      { id: "mono-black", name: "One color, black", use: "Faxes, forms, receipts, single-color printing." },
      { id: "mono-white", name: "One color, white", use: "Vinyl on a colored vehicle, shirts, window decals." },
    ],
  };
}

const PHOTO_NOTES: Record<string, string> = {
  painting: "Clean edges and finished rooms in natural light. Show the crew prepping and taping, not just the result.",
  roofing: "Wide shots of finished roofs from the street, plus close-ups of flashing and ridge work. Safety gear visible.",
  plumbing: "Neat installs, clean work areas, the tech at work in uniform. No messy leaks unless it's a before shot.",
  electrical: "Tidy panels, finished fixtures, the electrician at work with proper gear. Keep labels readable.",
  hvac: "Clean equipment installs, techs in uniform, thermostats and finished units. Avoid dusty, cluttered rooms.",
  landscaping: "Wide, sunny shots of finished yards, plus before and after from the same spot.",
  "tree-service": "Crews in safety gear, clean job sites after removal, equipment in good shape.",
  fencing: "Long straight runs at an angle that shows the line, plus close-ups of posts and hardware.",
  decks: "Finished decks styled with furniture at golden hour, plus framing shots that show the build quality.",
  "garage-doors": "Straight-on shots of the finished door with the house, plus springs and openers during service.",
};
export function photoGuide(industry: string) {
  return {
    trade: PHOTO_NOTES[industry] ?? "Real jobs and your real crew. Finished work in daylight, plus before and after from the same angle.",
    framing: ["Shoot level and straight; keep vertical lines vertical.", "Before and after: same spot, same angle, same time of day.", "Leave room around the subject so photos can be cropped for social posts."],
    lighting: ["Daylight, sun behind you.", "Turn on room lights indoors and open the blinds.", "No flash on shiny surfaces."],
    restrictions: ["No heavy filters, color casts or stickers.", "Ask before showing a customer's face, house number or license plate.", "Stock photos are labeled as samples and swapped for your own as soon as you have them."],
  };
}
export const ILLUSTRATION_STYLE = [
  "Simple line icons with rounded 2 px strokes on a 24 px grid.",
  "One color: your Primary on light backgrounds, white on dark.",
  "No gradients, 3D effects or clip art.",
  "Icons support words; they never replace a button label.",
];
export function iconLibrary(industry: string): IconId[] {
  const own = TRADE_ICONS[industry] ?? [];
  const general: IconId[] = ["house", "check", "shield", "truck", "hammer", "wrench", "sparkle", "hardhat"];
  return [...new Set([...own, ...general])].filter((i) => i in ICONS).slice(0, 10);
}

export const DONTS = [
  { id: "stretch", label: "Don't stretch or squash the logo." },
  { id: "recolor", label: "Don't change the logo's colors." },
  { id: "contrast", label: "Don't put it on a background with low contrast." },
  { id: "effects", label: "Don't add shadows, outlines or glows." },
  { id: "rotate", label: "Don't tilt or rotate it." },
  { id: "filter", label: "Don't put it over busy photos or run it through photo filters." },
] as const;
export const DOS = [
  "Use the version made for the background you're on.",
  "Keep the clear space empty.",
  "Use the SVG for print and signs; PNG for web, social and documents.",
  "Use your brand colors exactly, by HEX on screen and CMYK in print.",
];

export function brandFaq(src: BrandSource) {
  return [
    { q: "Which logo file do I send to a sign or shirt shop?", a: "The SVG. It scales to any size without getting blurry. If they ask for a PDF or EPS, send the SVG and ask them to convert it, or email us and we'll help." },
    { q: "Which file goes on Facebook, Google or Instagram?", a: "Use the profile image template for your profile photo and the cover template for Facebook. Both are in the templates folder, already sized." },
    { q: "Why do the print colors look slightly different?", a: "Screens and ink mix color differently. Give your printer the CMYK values and ask for a proof before a large order." },
    { q: "Can I change my brand colors later?", a: "Yes. Change them in your dashboard and we'll update your logo files and templates. Write to support@mysitezero.com." },
    { q: "Do I own my logo?", a: src.sample ? "Yes. Customers own the logo we deliver and can use it anywhere." : `Yes. ${src.name} owns this logo and can use it anywhere, even if you leave SiteZero.` },
    { q: "Where do I get the fonts?", a: "They're free from Google Fonts (link in the Typography section). Install them on your computer to use them in your own documents." },
  ];
}

// ---------- Voice ----------
/** Plain fallback when Claude can't write the voice; uses only the facts we have. */
export function fallbackVoice(name: string, trade: string, city?: string): BrandVoice {
  const where = city ? ` in ${city}` : "";
  const t = trade.toLowerCase();
  return {
    mission: `Do honest, careful ${t} work${where}, and make every customer glad they called.`,
    elevatorPitch: `${name} handles ${t} for homeowners${where}. We show up when we say we will, explain the job in plain words, give you a clear price before we start, and leave the place clean.`,
    taglines: ["Done right, the first time.", "Clear prices. Careful work.", `Your neighbors' ${t} pros.`],
    bioShort: `${name} provides ${t}${where}. Call or request a free estimate.`,
    bioLong: `${name} provides ${t} for homeowners${where}. We keep things simple: we listen, explain your options, give you a clear price before any work starts, and clean up when we're done. Call or request a free estimate on our website.`,
    traits: [
      { trait: "Straightforward", meaning: "Plain words, clear prices, no pressure." },
      { trait: "Dependable", meaning: "We do what we say, when we say." },
      { trait: "Neighborly", meaning: "Friendly and local, never stiff or salesy." },
    ],
    dos: ["Lead with what the customer gets.", "Use short sentences and everyday words.", "Give a clear next step: call, text or request an estimate."],
    donts: ["Don't promise what you can't guarantee.", "Don't use jargon without explaining it.", "Don't use ALL CAPS or lots of exclamation points."],
  };
}
