import type { IconId } from "./icons";

/** Logo types and settings. Plain data, safe for client components and the Site type. */
export type LogoType = "wordmark" | "lettermark" | "combination" | "emblem";
export type LogoStyle = "modern" | "classic" | "rugged" | "friendly";
export type LogoShape = "circle" | "rounded" | "hex" | "shield";
export type LogoVariant = "primary" | "dark" | "mono-black" | "mono-white" | "icon";

export interface LogoConfig {
  name: string;
  /** Second line, like "PAINTING CO." (from the name, or the trade). */
  sub?: string;
  type: LogoType;
  style: LogoStyle;
  /** 0 or 1: the style's main or alternate typeface. */
  face: 0 | 1;
  icon: IconId;
  shape: LogoShape;
  layout: "inline" | "stacked";
  upper: boolean;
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
