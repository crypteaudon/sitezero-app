import type { IconId } from "./icons";
import { TRADE_ICONS } from "./icons";
import type { BuilderInput, LogoConfig, LogoShape, LogoType } from "./types";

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

const SHAPES: LogoShape[] = ["rounded", "circle", "hex", "shield"];

/** Six options for a round (round 1 or 2), spread across the chosen types, layouts and shapes. */
export function generateOptions(input: BuilderInput & { style: NonNullable<BuilderInput["style"]> }, round: 1 | 2): LogoConfig[] {
  const types = input.types.length ? input.types : (["combination", "lettermark", "wordmark", "emblem"] as LogoType[]);
  const icons = [...new Set([input.icon, ...(TRADE_ICONS[input.industry] ?? ["house", "check"])].filter(Boolean))] as IconId[];
  const out: LogoConfig[] = [];
  const seen = new Set<string>();
  const base = round === 1 ? 0 : 3;
  for (let i = 0; out.length < 6 && i < 40; i++) {
    const type = types[(i + base) % types.length]!;
    const layout = (i + base) % 2 === 0 ? "inline" : "stacked";
    const shape = SHAPES[(Math.floor(i / types.length) + i + base) % SHAPES.length]!;
    const face = ((i + base + Math.floor(i / 4) + (round === 2 ? 1 : 0)) % 2) as 0 | 1;
    const icon = type === "emblem" ? icons[round === 1 ? 0 : 1 % icons.length]! : icons[(i + base) % icons.length]!;
    const upper = input.style === "rugged" ? i % 5 !== 4 : input.style === "friendly" ? i % 5 === 4 : (i + base) % 3 === 0;
    const cfg: LogoConfig = {
      name: input.name,
      ...(input.sub ? { sub: input.sub } : {}),
      type,
      style: input.style,
      face,
      icon,
      shape,
      layout: type === "wordmark" || type === "emblem" ? "inline" : layout,
      upper,
      ...input.palette,
    };
    const key = JSON.stringify([cfg.type, cfg.layout, cfg.shape, cfg.face, cfg.icon, cfg.upper]);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cfg);
  }
  return out;
}
