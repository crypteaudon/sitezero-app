import "server-only";
import { ICONS, type IconId } from "./icons";
import { drawLogo } from "./draw";
import { USES, vibeById } from "./vibes";
import { cleanSymbol } from "./symbol";
import { generateOptions } from "./options";
import { CROSS_TOOLS, type BuilderInput, type CrossTool, type LogoBrief, type LogoConfig, type LogoStyle, type LogoType } from "./types";

const TYPES: LogoType[] = ["wordmark", "lettermark", "combination", "emblem", "boxed", "stack"];
const STYLES: LogoStyle[] = ["modern", "classic", "rugged", "friendly", "bold", "tech", "luxury", "script", "eco"];
const CASES = ["upper", "lower", "title"] as const;
const FLOURISHES = ["none", "bar", "swoosh", "roofline", "peaks"] as const;
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Checks builder answers from the browser. Returns a clean input or an error message. */
export function cleanInput(raw: unknown, industry: string): BuilderInput | string {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = String(r.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (name.length < 2) return "Enter your business name as it should appear on the logo.";
  const sub = String(r.sub ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
  const types = (Array.isArray(r.types) ? r.types : []).filter((t): t is LogoType => TYPES.includes(t as LogoType));
  const style = STYLES.includes(r.style as LogoStyle) ? (r.style as LogoStyle) : undefined;
  const pal = (r.palette ?? {}) as Record<string, unknown>;
  const palette = { primary: String(pal.primary ?? ""), accent: String(pal.accent ?? ""), ink: String(pal.ink ?? "#111827") };
  if (!HEX.test(palette.primary) || !HEX.test(palette.accent) || !HEX.test(palette.ink)) return "Pick your colors.";
  const icon = typeof r.icon === "string" && r.icon in ICONS ? (r.icon as IconId) : undefined;
  const contactName = String(r.contactName ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  const contactTitle = String(r.contactTitle ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
  const brief = cleanBrief(r.brief);
  return {
    name,
    ...(sub ? { sub } : {}),
    industry,
    types,
    ...(style ? { style } : {}),
    ...(brief ? { brief } : {}),
    palette,
    ...(icon ? { icon } : {}),
    ...(contactName ? { contactName } : {}),
    ...(contactTitle ? { contactTitle } : {}),
  };
}

export const optionsFor = (input: BuilderInput, round: 1 | 2) => generateOptions({ ...input, style: input.style ?? styleFromBrief(input.brief) }, round);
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
    face: Math.max(0, Math.min(7, Math.round(Number(r.face) || 0))),
    icon: typeof r.icon === "string" && r.icon in ICONS ? (r.icon as IconId) : "house",
    shape: (["circle", "rounded", "hex", "shield"] as const).includes(r.shape as never) ? (r.shape as LogoConfig["shape"]) : "rounded",
    layout: r.layout === "stacked" ? "stacked" : r.layout === "right" ? "right" : "inline",
    upper: r.case ? r.case === "upper" : Boolean(r.upper),
    ...(CASES.includes(r.case as never) ? { case: r.case as LogoConfig["case"] } : {}),
    ...(FLOURISHES.includes(r.flourish as never) ? { flourish: r.flourish as LogoConfig["flourish"] } : {}),
    ...(r.ring ? { ring: true } : {}),
    ...(r.retro ? { retro: true } : {}),
    ...(typeof r.motto === "string" && r.motto.trim() ? { motto: r.motto.trim().slice(0, 40) } : {}),
    ...(Array.isArray(r.crossed) && r.crossed.length === 2 && r.crossed.every((t) => (CROSS_TOOLS as readonly unknown[]).includes(t)) ? { crossed: r.crossed as [CrossTool, CrossTool] } : {}),
    ...(cleanSymbol(r.symbol) ? { symbol: cleanSymbol(r.symbol)!, ...(r.art === "recraft" ? { art: "recraft" as const } : {}) } : {}),
    ...(["swap", "free", "boxed"].includes(r.integrate as string) ? { integrate: r.integrate as LogoConfig["integrate"] } : {}),
    primary: String(r.primary).toUpperCase(),
    accent: String(r.accent).toUpperCase(),
    ink: String(r.ink).toUpperCase(),
  };
}

const text = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const list = (v: unknown, max: number, each = 40) => (Array.isArray(v) ? v.map((x) => text(x, each)).filter(Boolean).slice(0, max) : []);

export function cleanBrief(raw: unknown): LogoBrief | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const b: LogoBrief = {
    vibes: list(r.vibes, 2).filter((v) => vibeById(v)),
    uses: list(r.uses, 5).filter((u) => USES.some((x) => x.id === u)),
    ...(r.designerColors ? { designerColors: true } : {}),
  };
  const ex = (r.existing ?? null) as { url?: unknown; use?: unknown } | null;
  if (ex && typeof ex.url === "string" && /^https:\/\//.test(ex.url) && ["refresh", "keep", "fresh"].includes(ex.use as string)) {
    b.existing = { url: ex.url.slice(0, 500), use: ex.use as "refresh" | "keep" | "fresh" };
  }
  const comps = list(r.competitors, 3, 300).filter((u) => /^https?:\/\/[^\s]+\.[a-z]{2,}/i.test(u));
  if (comps.length) b.competitors = comps;
  for (const [k, max] of [["different", 300], ["avoid", 300], ["tagline", 60], ["story", 400]] as const) {
    const v = text(r[k], max);
    if (v) b[k] = v;
  }
  return b;
}

/** Lettering style from the first vibe, when the owner didn't pick one. */
export function styleFromBrief(b?: LogoBrief): LogoStyle {
  return (b?.vibes[0] && vibeById(b.vibes[0])?.style) || "modern";
}
