import "server-only";
import { ICONS, type IconId } from "./icons";
import { drawLogo } from "./draw";
import { generateOptions } from "./options";
import type { BuilderInput, LogoConfig, LogoStyle, LogoType } from "./types";

const TYPES: LogoType[] = ["wordmark", "lettermark", "combination", "emblem"];
const STYLES: LogoStyle[] = ["modern", "classic", "rugged", "friendly"];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Checks builder answers from the browser. Returns a clean input or an error message. */
export function cleanInput(raw: unknown, industry: string): BuilderInput | string {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = String(r.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (name.length < 2) return "Enter your business name as it should appear on the logo.";
  const sub = String(r.sub ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
  const types = (Array.isArray(r.types) ? r.types : []).filter((t): t is LogoType => TYPES.includes(t as LogoType));
  const style = STYLES.includes(r.style as LogoStyle) ? (r.style as LogoStyle) : "modern";
  const pal = (r.palette ?? {}) as Record<string, unknown>;
  const palette = { primary: String(pal.primary ?? ""), accent: String(pal.accent ?? ""), ink: String(pal.ink ?? "#111827") };
  if (!HEX.test(palette.primary) || !HEX.test(palette.accent) || !HEX.test(palette.ink)) return "Pick your colors.";
  const icon = typeof r.icon === "string" && r.icon in ICONS ? (r.icon as IconId) : undefined;
  const contactName = String(r.contactName ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  const contactTitle = String(r.contactTitle ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
  return {
    name,
    ...(sub ? { sub } : {}),
    industry,
    types,
    style,
    palette,
    ...(icon ? { icon } : {}),
    ...(contactName ? { contactName } : {}),
    ...(contactTitle ? { contactTitle } : {}),
  };
}

export const optionsFor = (input: BuilderInput, round: 1 | 2) => generateOptions(input, round);
export const svgsFor = (configs: LogoConfig[]) => configs.map((c) => drawLogo(c).svg);

/** Checks a full config sent back from the admin studio. */
export function cleanConfig(raw: unknown): LogoConfig | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = String(r.name ?? "").trim().slice(0, 40);
  if (name.length < 2 || !TYPES.includes(r.type as LogoType) || !STYLES.includes(r.style as LogoStyle)) return null;
  if (![r.primary, r.accent, r.ink].every((h) => HEX.test(String(h)))) return null;
  const sub = String(r.sub ?? "").trim().slice(0, 32);
  return {
    name,
    ...(sub ? { sub } : {}),
    type: r.type as LogoType,
    style: r.style as LogoStyle,
    face: r.face === 1 ? 1 : 0,
    icon: typeof r.icon === "string" && r.icon in ICONS ? (r.icon as IconId) : "house",
    shape: (["circle", "rounded", "hex", "shield"] as const).includes(r.shape as never) ? (r.shape as LogoConfig["shape"]) : "rounded",
    layout: r.layout === "stacked" ? "stacked" : "inline",
    upper: Boolean(r.upper),
    primary: String(r.primary).toUpperCase(),
    accent: String(r.accent).toUpperCase(),
    ink: String(r.ink).toUpperCase(),
  };
}
