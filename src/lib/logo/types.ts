import type { IconId } from "./icons";

export const CROSS_TOOLS = ["hammer", "wrench", "brush", "screwdriver", "saw"] as const;
export type CrossTool = (typeof CROSS_TOOLS)[number];

/** Logo types and settings. Plain data, safe for client components and the Site type. */
export type LogoType = "wordmark" | "lettermark" | "combination" | "emblem" | "boxed" | "stack";
/** Lettering families; each has several typefaces (see draw.ts FACES). */
export type LogoStyle = "modern" | "classic" | "rugged" | "friendly" | "bold" | "tech" | "luxury" | "script" | "eco";
export type LogoCase = "upper" | "lower" | "title";
/** Shape drawn with the name: a bar, a curved swoosh, a roofline or mountain peaks. */
export type LogoFlourish = "none" | "bar" | "swoosh" | "roofline" | "peaks";
export type LogoShape = "circle" | "rounded" | "hex" | "shield";
export type LogoVariant = "primary" | "dark" | "mono-black" | "mono-white" | "icon";

export interface LogoConfig {
  name: string;
  /** Second line, like "PAINTING CO." (from the name, or the trade). */
  sub?: string;
  type: LogoType;
  style: LogoStyle;
  /** Which of the style's typefaces (0 = main). */
  face: number;
  icon: IconId;
  shape: LogoShape;
  /** inline = mark left of the name; right = mark after the name; stacked = mark above. */
  layout: "inline" | "stacked" | "right";
  /** Older setting; `case` wins when set. */
  upper: boolean;
  case?: LogoCase;
  flourish?: LogoFlourish;
  /** Badge with the name curved around the top of a ring. */
  ring?: boolean;
  /** Retro badge: curved text on top, a ribbon banner with the name, nested rings. */
  retro?: boolean;
  /** Short line for badges and stacks (tagline or trade). Never invented facts like a founding year. */
  motto?: string;
  /** Two solid tools crossed in an X (retro badges), drawn instead of a single symbol. */
  crossed?: [CrossTool, CrossTool];
  /**
   * How the icon joins the name: swap = the icon replaces a letter "o" in the name;
   * free = the icon stands on its own, no container, sized to the lettering; boxed = icon in a shape.
   */
  integrate?: "swap" | "free" | "boxed";
  /** A custom symbol drawn by the AI designer (sanitized SVG on a 100×100 grid with color tokens). Used in place of the icon. */
  symbol?: string;
  /** Where the symbol came from: "recraft" = drawn by the image model, otherwise hand-drawn by Claude. */
  art?: "recraft";
  primary: string;
  accent: string;
  ink: string;
}

/** The owner's short creative brief. */
export interface LogoBrief {
  /** Why homeowners pick them over the other guys. */
  different?: string;
  /** Up to 2 vibe ids (see vibes.ts). */
  vibes: string[];
  /** Where the logo goes first (see vibes.ts). */
  uses: string[];
  /** Hard no's: colors, symbols, looks. */
  avoid?: string;
  tagline?: string;
  /** True when they leave colors to the designer. */
  designerColors?: boolean;
  /** Their current logo and what to do with it. */
  existing?: { url: string; use: "refresh" | "keep" | "fresh" };
  /** The story behind the business name. */
  story?: string;
  /** Links to competitors' sites, pages or logo images, to stand apart from. */
  competitors?: string[];
}

export interface BuilderInput {
  name: string;
  sub?: string;
  industry: string;
  types: LogoType[];
  /** Lettering style; empty lets the brief decide. */
  style?: LogoStyle;
  palette: { primary: string; accent: string; ink: string };
  icon?: IconId;
  /** For business cards and the email signature (optional). */
  contactName?: string;
  contactTitle?: string;
  brief?: LogoBrief;
}

/** Brand voice written once when a brand kit is delivered. */
export interface BrandVoice {
  mission: string;
  elevatorPitch: string;
  taglines: string[];
  bioShort: string;
  bioLong: string;
  traits: { trait: string; meaning: string }[];
  dos: string[];
  donts: string[];
}

/** Logo builder progress and the delivered logo (content.logoDesign). */
export interface LogoDesign {
  input?: BuilderInput;
  /** Automated rounds used (max 2). */
  rounds: number;
  /** The current round's options, and why each fits the brief. */
  options?: LogoConfig[];
  reasons?: string[];
  /** What they asked to change for round 2, and the options they liked. */
  feedback?: { notes: string; liked: number[] };
  /** Refined versions of one option the owner liked (up to 3 refinements in all). */
  refine?: { from: LogoConfig; options: LogoConfig[]; reasons: string[]; count: number };
  /** Picked and waiting on payment. */
  pending?: { config: LogoConfig; product: "logo" | "brand_kit" };
  /** Manual review asked for after two rounds. */
  manual?: { notes: string; product: "logo" | "brand_kit"; requestedAt: string; paid?: boolean };
  /** Delivered logo. */
  final?: LogoConfig;
  deliveredAt?: string;
  /** Brand kit voice and copy (brand kit only). */
  voice?: BrandVoice;
}
