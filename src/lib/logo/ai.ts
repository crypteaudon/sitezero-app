import "server-only";
import { INDUSTRY_PROFILES } from "../industries";
import { callTool } from "../research/claude";
import { contrast } from "./brand";
import { cleanConfig, optionsFor } from "./builder";
import { ICONS, TRADE_ICONS } from "./icons";
import { BRAND_TRAITS, USES, vibeById } from "./vibes";
import { STYLE_NOTES, facesFor } from "./draw";
import { letteringFor } from "./options";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { BuilderInput, LogoConfig } from "./types";

/**
 * Turns the creative brief into six logo directions. Claude chooses from the generator's real
 * settings (type, lettering, icon, shape, colors) and says in one line why each fits the brief;
 * the drawing itself is ours. Falls back to the plain generator if Claude is unavailable.
 */
const TOOL = {
  name: "logo_directions",
  description: "Six logo directions for a small home-service business, chosen from the settings the logo drawer supports.",
  input_schema: {
    type: "object",
    properties: {
      options: {
        type: "array",
        minItems: 6,
        maxItems: 6,
        items: {
          type: "object",
          properties: {
            type: { enum: ["combination", "lettermark", "wordmark", "emblem", "boxed"], description: "combination = icon in a shape beside or above the name; lettermark = initials in a shape beside the name; wordmark = name only, with an optional flourish; emblem = badge (shield or circle with icon, name and ribbon, or with ring=true a round seal with the name curved around the top); boxed = name knocked out of a solid block, like a patch." },
            style: { enum: Object.keys(STYLE_NOTES), description: Object.entries(STYLE_NOTES).map(([k, v]) => `${k} = ${v}`).join("; ") },
            face: { type: "integer", minimum: 0, maximum: 3, description: "Which typeface within the style (0 = main; others listed in order in the style notes)." },
            case: { enum: ["upper", "lower", "title"], description: "upper = ALL CAPS, lower = all lowercase, title = as the name is written." },
            flourish: { enum: ["none", "bar", "swoosh", "roofline", "peaks"], description: "Shape with the name: bar or swoosh under it; roofline or mountain peaks over it." },
            ring: { type: "boolean", description: "Emblem only: round seal with curved text." },
            icon: { enum: Object.keys(ICONS) },
            shape: { enum: ["rounded", "circle", "hex", "shield"] },
            layout: { enum: ["inline", "stacked", "right"], description: "inline = mark left of the name; right = mark after the name; stacked = mark above the name." },
            sub: { type: "string", description: "Leave empty: the drawer splits trade words like \"Painting Co.\" onto the second line by itself. Only when the name has no trade words, you may put the owner's tagline here if it is 30 characters or fewer." },
            primary: { type: "string", description: "Main color, #RRGGBB." },
            accent: { type: "string", description: "Accent color, #RRGGBB, clearly different from primary." },
            ink: { type: "string", description: "Near-black text color, #RRGGBB." },
            why: { type: "string", description: "One plain sentence (under 20 words) tying this option to the owner's brief. No promises about results." },
          },
          required: ["type", "style", "face", "icon", "shape", "layout", "case", "flourish", "primary", "accent", "ink", "why"],
        },
      },
    },
    required: ["options"],
  },
} as const;

export async function designOptions(
  input: BuilderInput,
  round: 1 | 2,
  feedback?: { notes: string; liked: LogoConfig[] },
  previous?: LogoConfig[],
): Promise<{ configs: LogoConfig[]; reasons: string[] }> {
  const b = input.brief;
  const L = letteringFor(input);
  const picked = [...input.types.map((t) => `style-${t}`), ...(b?.vibes ?? []).map((v) => `vibe-${v}`)];
  const brands = brandsFor(picked);
  const examples = brands.map((x) => `${x} (${BRAND_TRAITS[x] ?? ""})`);
  const lines = [
    `Business name on the logo: ${input.name}`,
    b?.tagline ? `Tagline: ${b.tagline}` : "",
    `Trade: ${INDUSTRY_PROFILES[input.industry as keyof typeof INDUSTRY_PROFILES]?.label ?? input.industry}`,
    `Icons that suit the trade: ${(TRADE_ICONS[input.industry] ?? []).join(", ") || "house, check"}`,
    input.types.length ? `Logo types they like: ${input.types.join(", ")} (use mostly these)` : "Logo types: show a mix",
    input.style ? `Lettering style they picked: ${input.style} (use it for most options)` : "",
    `Colors they picked: main ${input.palette.primary}, accent ${input.palette.accent} (use these for at least 4 options; others may try a close variation)`,
    "Choose icons that fit the trade and what they said about themselves.",
    b?.different ? `Why homeowners pick them: ${b.different}` : "",
    b?.vibes.length ? `Vibe: ${b.vibes.map((v) => vibeById(v)?.label).filter(Boolean).join(" + ")}. Lettering MUST match: use only these style + case pairs: ${L.styles.map((st) => `${st} (${L.casesFor(st).join("/")})`).join(", ")}.` : "",
    examples.length ? `Brand examples on the cards they picked (match their casing and shapes, never copy them): ${examples.join("; ")}` : "",
    b?.designerColors ? `Colors: designer's choice (ignore the colors above). Good sets for this vibe (main, accent, text): ${L.palettes.map((p) => p.join("/")).join("; ") || "your pick"}` : "",
    b?.uses.length ? `Where it goes first: ${b.uses.map((u) => { const x = USES.find((y) => y.id === u); return x ? `${x.label} (${x.note.toLowerCase()})` : ""; }).filter(Boolean).join("; ")}` : "",
    b?.avoid ? `Hard no's: ${b.avoid}` : "",
    round === 2 && previous ? `This is round 2. Round 1 showed: ${previous.map((c) => `${c.type}/${c.style}/${c.icon}/${c.shape}`).join("; ")}. Make all six clearly different from those.` : "",
    feedback?.liked.length ? `They liked these from round 1 (keep what works, vary the rest): ${feedback.liked.map((c) => `${c.type}/${c.style}/${c.icon}/${c.shape}/${c.primary}`).join("; ")}` : "",
    feedback?.notes ? `What they want changed: ${feedback.notes}` : "",
  ].filter(Boolean);
  const out = (await callTool({
    system:
      "You are a logo designer for small local home-service businesses. Choose six distinct, professional directions from the allowed settings only. " +
      "Respect the owner's picks and anything they said to avoid. Truck, sign and shirt use favors bold, simple marks with strong contrast. " +
      "Match the casing of the brand examples they picked: if those are lowercase, include lowercase options. Script lettering is never all caps. " +
      "Pick icons from what they said about themselves (24/7 or fast: bolt or clock; family: house or heart; eco: leaf or sprout) and their trade. " +
      "Keep colors readable: primary and ink must be dark enough for white text on them. Vary type, shape and icon across the six.",
    user: lines.join("\n"),
    tool: TOOL as never,
    maxTokens: 2000,
    timeoutMs: 40_000,
  })) as { options?: Record<string, unknown>[] } | null;

  const configs: LogoConfig[] = [];
  const reasons: string[] = [];
  for (const o of out?.options ?? []) {
    const c = cleanConfig({ ...o, name: input.name, sub: (o.sub as string) || "" });
    // White marks must read on the main color unless it's the owner's own pick.
    if (!c || ((b?.designerColors || c.primary !== input.palette.primary.toUpperCase()) && contrast(c.primary, "#FFFFFF") < 3)) continue;
    if (b?.vibes.length) {
      if (!L.styles.includes(c.style)) c.style = L.styles[0]!;
      const sc = L.casesFor(c.style);
      if (c.case && !sc.includes(c.case) && c.type !== "emblem") c.case = sc[0]!;
    }
    configs.push(c);
    reasons.push(String(o.why ?? "").slice(0, 160));
  }
  // Fill any gap with the plain generator so there are always six.
  if (configs.length < 6) {
    for (const c of optionsFor(input, round)) {
      if (configs.length >= 6) break;
      configs.push(c);
      reasons.push("");
    }
  }
  // If most of their brand examples are lowercase, make sure some options are too.
  const lowerBrands = brands.filter((x) => LOWERCASE_BRANDS.has(x)).length;
  if (lowerBrands >= 2 && configs.filter((c) => c.case === "lower").length < 2) {
    let need = 2 - configs.filter((c) => c.case === "lower").length;
    for (const c of configs) {
      if (need <= 0) break;
      if (c.case !== "lower" && c.type !== "emblem" && facesFor(c)[0] !== "pacifico" && (!b?.vibes.length || L.casesFor(c.style).includes("lower"))) { c.case = "lower"; c.upper = false; need--; }
    }
  }
  return { configs: configs.slice(0, 6), reasons: reasons.slice(0, 6) };
}

const LOWERCASE_BRANDS = new Set(["amazon", "google", "carhartt", "patagonia"]);

/** Brand names on the cards the owner picked (from the example files: style-<type>-<n>-<brand>.png). */
function brandsFor(cards: string[]): string[] {
  try {
    const files = readdirSync(join(process.cwd(), "public", "brand-examples"));
    return [...new Set(files.filter((f) => cards.some((c) => f.startsWith(`${c}-`))).map((f) => f.replace(/\.[a-z]+$/, "").split("-").pop()!).filter(Boolean))];
  } catch {
    return [];
  }
}
