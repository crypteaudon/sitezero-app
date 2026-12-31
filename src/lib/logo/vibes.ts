import type { LogoConfig, LogoStyle } from "./types";

/** Vibe cards in the logo brief: each shows a sample in that direction and steers the lettering and colors. */
export const VIBES: { id: string; label: string; note: string; style: LogoStyle; sample: Partial<LogoConfig> }[] = [
  { id: "fast", label: "Fast and emergency-ready", note: "Urgent, bold, easy to spot", style: "modern", sample: { type: "combination", style: "modern", face: 0, shape: "rounded", upper: true, primary: "#B91C1C", accent: "#F59E0B", ink: "#111827" } },
  { id: "classic", label: "Classic and family-owned", note: "Trusted, traditional, warm", style: "classic", sample: { type: "emblem", style: "classic", face: 0, shape: "circle", upper: true, primary: "#1E3A8A", accent: "#B45309", ink: "#0F172A" } },
  { id: "modern", label: "Modern and high-tech", note: "Clean, sharp, current", style: "modern", sample: { type: "lettermark", style: "modern", face: 1, shape: "hex", upper: false, primary: "#0369A1", accent: "#22D3EE", ink: "#0B1B3F" } },
  { id: "rugged", label: "Rugged and heavy-duty", note: "Tough, strong, built to last", style: "rugged", sample: { type: "emblem", style: "rugged", face: 0, shape: "shield", upper: true, primary: "#111111", accent: "#EAB308", ink: "#111111" } },
  { id: "eco", label: "Clean and eco-friendly", note: "Fresh, natural, friendly", style: "friendly", sample: { type: "combination", style: "friendly", face: 0, shape: "circle", layout: "stacked", upper: false, primary: "#166534", accent: "#84CC16", ink: "#14251A" } },
  { id: "luxury", label: "High-end", note: "Refined, premium, quiet", style: "classic", sample: { type: "wordmark", style: "classic", face: 1, shape: "rounded", upper: true, primary: "#1C1917", accent: "#B8860B", ink: "#1C1917" } },
];
export const vibeById = (id: string) => VIBES.find((v) => v.id === id);

/** Where the logo goes first; each note tells the designer (and the AI) what the logo must survive. */
export const USES: { id: string; label: string; note: string }[] = [
  { id: "truck", label: "Truck or van", note: "Readable from a moving car" },
  { id: "shirts", label: "Shirts and hats", note: "Clean lines, no tiny details" },
  { id: "signs", label: "Yard signs and door hangers", note: "Big, bold, high contrast" },
  { id: "web", label: "Website and Google", note: "Works small, as an icon too" },
  { id: "print", label: "Cards and invoices", note: "Sharp in one color" },
];
