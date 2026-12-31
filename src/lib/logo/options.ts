import type { IconId } from "./icons";
import { TRADE_ICONS } from "./icons";
import type { BuilderInput, CrossTool, LogoCase, LogoConfig, LogoFlourish, LogoShape, LogoStyle, LogoType } from "./types";
import { VIBE_LETTERING } from "./vibes";

/** Color sets owners pick from in the logo builder (or "my site colors"). */
export const PALETTES: { id: string; name: string; primary: string; accent: string; ink: string }[] = [
  { id: "navy-orange", name: "Navy and orange", primary: "#1E3A8A", accent: "#F97316", ink: "#0F172A" },
  { id: "forest-gold", name: "Forest and gold", primary: "#166534", accent: "#EAB308", ink: "#14251A" },
  { id: "red-charcoal", name: "Red and charcoal", primary: "#B91C1C", accent: "#374151", ink: "#111827" },
  { id: "sky-navy", name: "Sky and navy", primary: "#0284C7", accent: "#0F2A5A", ink: "#0B1B3F" },
  { id: "teal-coral", name: "Teal and coral", primary: "#0F766E", accent: "#FB7185", ink: "#102A28" },
  { id: "black-yellow", name: "Black and yellow", primary: "#111111", accent: "#FACC15", ink: "#111111" },
  { id: "purple-lime", name: "Purple and lime", primary: "#6D28D9", accent: "#84CC16", ink: "#1E1235" },
  { id: "brown-sand", name: "Brown and sand", primary: "#7C4A2D", accent: "#D6B98C", ink: "#2A1A10" },
];

export type { BuilderInput };

/** Tools that cross nicely on a retro badge, per trade. */
const TOOL_PAIRS: Record<string, [CrossTool, CrossTool]> = {
  handyman: ["hammer", "wrench"], remodeling: ["hammer", "saw"], plumbing: ["wrench", "wrench"], painting: ["brush", "brush"],
  flooring: ["hammer", "saw"], decks: ["hammer", "saw"], fencing: ["hammer", "saw"], electrical: ["screwdriver", "wrench"], hvac: ["wrench", "screwdriver"],
};

const SHAPES: LogoShape[] = ["rounded", "circle", "hex", "shield"];

/** Lettering choices allowed by the brief's vibes (all styles when no vibe was picked). */
export function letteringFor(input: BuilderInput) {
  const vibes = (input.brief?.vibes ?? []).map((v) => VIBE_LETTERING[v]).filter(Boolean);
  const all: LogoCase[] = ["title", "lower", "upper"];
  if (!vibes.length) return { styles: [input.style ?? "modern", "tech", "classic", "rugged"] as LogoStyle[], cases: all, casesFor: (_s: LogoStyle) => all, flourishes: ["none", "swoosh", "bar", "peaks"] as LogoFlourish[], palettes: [] as [string, string, string][] };
  const uniq = <T,>(xs: T[]) => [...new Set(xs)];
  // Each style keeps the letter cases of the vibe it came from (classic serif isn't set lowercase just because rugged allows it).
  const byStyle = new Map<LogoStyle, LogoCase[]>();
  for (const v of vibes) for (const st of v!.styles) byStyle.set(st, uniq([...(byStyle.get(st) ?? []), ...v!.cases]));
  const cases = uniq(vibes.flatMap((v) => v!.cases));
  return {
    casesFor: (st: LogoStyle) => byStyle.get(st) ?? cases,
    styles: uniq([...(input.style ? [input.style] : []), ...vibes.flatMap((v) => v!.styles)]),
    cases: uniq(vibes.flatMap((v) => v!.cases)),
    flourishes: uniq(vibes.flatMap((v) => v!.flourishes)),
    palettes: vibes.flatMap((v) => v!.palettes),
  };
}

/** Six options for a round (round 1 or 2), spread across the chosen types, lettering, layouts and shapes. */
export function generateOptions(input: BuilderInput & { style: NonNullable<BuilderInput["style"]> }, round: 1 | 2): LogoConfig[] {
  const picked = input.types.length ? input.types : (["combination", "wordmark", "emblem", "lettermark"] as LogoType[]);
  // Each pick brings its close variants: name only → stack, badge → retro badge.
  const types = picked.flatMap((t) => (t === "wordmark" ? ["wordmark", "stack"] : [t])) as LogoType[];
  const icons = [...new Set([input.icon, ...(TRADE_ICONS[input.industry] ?? ["house", "check"])].filter(Boolean))] as IconId[];
  const L = letteringFor(input);
  const out: LogoConfig[] = [];
  const seen = new Set<string>();
  const base = round === 1 ? 0 : 3;
  const LAYOUTS = ["inline", "stacked", "right"] as const;
  for (let i = 0; out.length < 6 && i < 60; i++) {
    const k = i + base;
    const type = types[k % types.length]!;
    const style = L.styles[(k + Math.floor(i / 3)) % L.styles.length]!;
    const sc = L.casesFor(style);
    const kase = sc[Math.floor(k / L.styles.length) % sc.length]!;
    const flourish = L.flourishes[(k * 2 + Math.floor(i / 4)) % L.flourishes.length]!;
    const shape = SHAPES[(Math.floor(i / types.length) + k) % SHAPES.length]!;
    const face = (k + Math.floor(i / 5)) % 6;
    const icon = icons[k % icons.length]!;
    const pal = input.brief?.designerColors && L.palettes.length ? L.palettes[k % L.palettes.length]! : null;
    const cfg: LogoConfig = {
      name: input.name,
      ...(input.sub ? { sub: input.sub } : {}),
      type,
      style,
      face,
      icon,
      shape: type === "emblem" ? (k % 2 ? "circle" : "shield") : shape,
      layout: type === "combination" || type === "lettermark" ? LAYOUTS[k % 3]! : "inline",
      upper: kase === "upper",
      case: type === "emblem" ? "upper" : kase,
      flourish: type === "emblem" || type === "lettermark" ? "none" : flourish,
      ...(type === "combination" ? { integrate: (["free", "swap", "boxed"] as const)[k % 3]! } : type === "lettermark" ? { integrate: (["boxed", "free"] as const)[k % 2]! } : {}),
      ...(type === "emblem" ? (k % 3 === 0 ? { retro: true, ...(TOOL_PAIRS[input.industry] && k % 2 === 0 ? { crossed: TOOL_PAIRS[input.industry] } : {}) } : k % 3 === 1 ? { ring: true } : {}) : {}),
      ...(input.brief?.tagline ? { motto: input.brief.tagline.slice(0, 40) } : {}),
      ...(pal ? { primary: pal[0], accent: pal[1], ink: pal[2] } : input.palette),
    };
    const key = JSON.stringify([cfg.type, cfg.style, cfg.case, cfg.flourish, cfg.layout, cfg.shape, cfg.face, cfg.ring, cfg.integrate]);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cfg);
  }
  return out;
}
