import type { LogoCase, LogoConfig, LogoFlourish, LogoStyle } from "./types";

/** Vibe cards in the logo brief: each shows a sample in that direction and steers the lettering and colors. */
export const VIBES: { id: string; label: string; note: string; like: string; style: LogoStyle; sample: Partial<LogoConfig> }[] = [
  { id: "fast", like: "FedEx, Red Bull, AutoZone", label: "Fast and emergency-ready", note: "Urgent, bold, easy to spot", style: "bold", sample: { type: "combination", style: "bold", face: 0, shape: "rounded", case: "upper", flourish: "none", integrate: "free", primary: "#B91C1C", accent: "#F59E0B", ink: "#111827" } },
  { id: "classic", like: "Hershey's, L.L.Bean, Smucker's", label: "Classic and family-owned", note: "Trusted, traditional, warm", style: "classic", sample: { type: "wordmark", style: "classic", face: 1, shape: "circle", flourish: "peaks", case: "title", upper: false, primary: "#1E3A8A", accent: "#B45309", ink: "#0F172A" } },
  { id: "modern", like: "Tesla, Google, Ring", label: "Modern and high-tech", note: "Clean, sharp, current", style: "tech", sample: { type: "wordmark", style: "tech", face: 0, shape: "hex", case: "lower", flourish: "none", upper: false, primary: "#0369A1", accent: "#22D3EE", ink: "#0B1B3F" } },
  { id: "rugged", like: "Caterpillar, Carhartt, Jeep", label: "Rugged and heavy-duty", note: "Tough, strong, built to last", style: "rugged", sample: { type: "emblem", ring: true, style: "rugged", face: 0, shape: "circle", upper: true, primary: "#111111", accent: "#EAB308", ink: "#111111" } },
  { id: "eco", like: "Whole Foods, Method, Patagonia", label: "Clean and eco-friendly", note: "Fresh, natural, friendly", style: "eco", sample: { type: "boxed", style: "eco", face: 0, shape: "circle", case: "lower", flourish: "peaks", upper: false, primary: "#166534", accent: "#84CC16", ink: "#14251A" } },
  { id: "luxury", like: "Rolex, Tiffany & Co., Lexus", label: "High-end", note: "Refined, premium, quiet", style: "luxury", sample: { type: "wordmark", style: "luxury", face: 0, shape: "rounded", case: "upper", flourish: "none", upper: true, primary: "#1C1917", accent: "#B8860B", ink: "#1C1917" } },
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

/**
 * The lettering each vibe allows. Every option for a brief with that vibe uses one of these styles
 * and letter cases, so the lettering always matches the vibe.
 */
export const VIBE_LETTERING: Record<string, { styles: LogoStyle[]; cases: LogoCase[]; flourishes: LogoFlourish[]; palettes: [string, string, string][] }> = {
  fast: { styles: ["bold", "modern"], cases: ["upper", "title"], flourishes: ["none", "bar"], palettes: [["#B91C1C", "#F59E0B", "#111827"], ["#C2410C", "#FACC15", "#111111"], ["#1D4ED8", "#F97316", "#0F172A"]] },
  classic: { styles: ["classic", "script"], cases: ["title", "upper"], flourishes: ["none", "peaks", "roofline"], palettes: [["#1E3A8A", "#B45309", "#0F172A"], ["#14532D", "#A16207", "#14251A"], ["#7F1D1D", "#B45309", "#1C1917"]] },
  modern: { styles: ["tech", "modern"], cases: ["lower", "title"], flourishes: ["none"], palettes: [["#0369A1", "#22D3EE", "#0B1B3F"], ["#4338CA", "#38BDF8", "#111827"], ["#0F766E", "#2DD4BF", "#0B1B1A"]] },
  rugged: { styles: ["rugged", "bold"], cases: ["upper", "lower"], flourishes: ["none", "bar"], palettes: [["#111111", "#EAB308", "#111111"], ["#3F3F46", "#F97316", "#18181B"], ["#78350F", "#FBBF24", "#1C1917"]] },
  eco: { styles: ["eco", "friendly"], cases: ["lower", "title"], flourishes: ["none", "peaks"], palettes: [["#166534", "#84CC16", "#14251A"], ["#0F766E", "#A3E635", "#102A28"], ["#3F6212", "#FACC15", "#1A2E05"]] },
  luxury: { styles: ["luxury"], cases: ["upper", "title"], flourishes: ["none"], palettes: [["#1C1917", "#B8860B", "#1C1917"], ["#0C0A09", "#A8A29E", "#0C0A09"], ["#172554", "#CA8A04", "#0F172A"]] },
};

/**
 * What each card means as a design direction. The brand logos on the cards illustrate the idea;
 * they are never copied (Amazon on "Icon and name" means "icon and name work as one unit", not a swoosh).
 */
export const CARD_INTENT: Record<string, string> = {
  "style-combination": "icon and name work together as one unit: the symbol is part of the lettering or sits with it as a single mark",
  "style-emblem": "everything contained in one shape, so it reads as a single badge or seal",
  "style-lettermark": "built around the initials; the monogram can stand alone at small sizes",
  "style-wordmark": "the name itself is the logo; distinctive lettering, no separate symbol",
  "vibe-fast": "energy and urgency: forward lean, strong weight, high contrast, warm hero color",
  "vibe-classic": "heritage and warmth: timeless serif or script lettering, calm balanced layout",
  "vibe-modern": "clean and current: geometric simplicity, generous space, minimal details",
  "vibe-rugged": "strength and durability: heavy, condensed or stencil lettering, solid shapes",
  "vibe-eco": "natural and approachable: soft or friendly lettering, organic symbol, earthy colors",
  "vibe-luxury": "refined and restrained: thin or widely spaced lettering, one color, lots of space",
};
