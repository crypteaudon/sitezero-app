import type { LogoCase, LogoConfig, LogoFlourish, LogoStyle } from "./types";

/** Vibe cards in the logo brief: each shows a sample in that direction and steers the lettering and colors. */
export const VIBES: { id: string; label: string; note: string; like: string; style: LogoStyle; sample: Partial<LogoConfig> }[] = [
  { id: "fast", like: "FedEx, Red Bull, AutoZone", label: "Fast and emergency-ready", note: "Urgent, bold, easy to spot", style: "bold", sample: { type: "combination", style: "bold", face: 0, shape: "rounded", case: "upper", flourish: "swoosh", primary: "#B91C1C", accent: "#F59E0B", ink: "#111827" } },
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
  fast: { styles: ["bold", "modern"], cases: ["upper", "title"], flourishes: ["swoosh", "bar", "none"], palettes: [["#B91C1C", "#F59E0B", "#111827"], ["#C2410C", "#FACC15", "#111111"], ["#1D4ED8", "#F97316", "#0F172A"]] },
  classic: { styles: ["classic", "script"], cases: ["title", "upper"], flourishes: ["peaks", "roofline", "none"], palettes: [["#1E3A8A", "#B45309", "#0F172A"], ["#14532D", "#A16207", "#14251A"], ["#7F1D1D", "#B45309", "#1C1917"]] },
  modern: { styles: ["tech", "modern"], cases: ["lower", "title"], flourishes: ["none", "swoosh", "bar"], palettes: [["#0369A1", "#22D3EE", "#0B1B3F"], ["#4338CA", "#38BDF8", "#111827"], ["#0F766E", "#2DD4BF", "#0B1B1A"]] },
  rugged: { styles: ["rugged", "bold"], cases: ["upper", "lower"], flourishes: ["none", "bar"], palettes: [["#111111", "#EAB308", "#111111"], ["#3F3F46", "#F97316", "#18181B"], ["#78350F", "#FBBF24", "#1C1917"]] },
  eco: { styles: ["eco", "friendly"], cases: ["lower", "title"], flourishes: ["peaks", "none", "swoosh"], palettes: [["#166534", "#84CC16", "#14251A"], ["#0F766E", "#A3E635", "#102A28"], ["#3F6212", "#FACC15", "#1A2E05"]] },
  luxury: { styles: ["luxury"], cases: ["upper", "title"], flourishes: ["none"], palettes: [["#1C1917", "#B8860B", "#1C1917"], ["#0C0A09", "#A8A29E", "#0C0A09"], ["#172554", "#CA8A04", "#0F172A"]] },
};

/** What the owner's brand examples look like, so the designer matches the casing and shapes they picked. */
export const BRAND_TRAITS: Record<string, string> = {
  amazon: "bold lowercase sans name with a curved swoosh under it, no box around it",
  harley: "badge: shield shape, condensed all-caps name on a horizontal band, words around it",
  ge: "script initials in a circle (monogram seal)",
  google: "clean geometric sans, mixed or lowercase, colorful, no icon",
  fedex: "heavy tight sans wordmark, two colors, hidden arrow idea",
  redbull: "bold sans name with a strong symbol under it, red and yellow",
  autozone: "heavy slanted italic letters with speed stripes, red and orange",
  llbean: "traditional serif name with a mountain illustration above it, one green color",
  carhartt: "lowercase wide techno lettering with a bold rounded symbol after the name",
  patagonia: "chunky lowercase serif knocked out of a dark block with a mountain skyline above",
  lexus: "very wide spaced capitals under a thin emblem, black",
};
