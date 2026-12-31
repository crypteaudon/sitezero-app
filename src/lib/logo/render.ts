import "server-only";
import { Resvg } from "@resvg/resvg-js";
import { strToU8, zipSync } from "fflate";
import { drawLogo, onBackground } from "./draw";
import { DONTS, iconLibrary, type BrandSource } from "./brand";
import { TEMPLATES, clearSpaceSvg, dontSvg, iconSvg, signatureHtml, templateSvg } from "./templates";
import type { LogoVariant } from "./types";

/** SVG to PNG (transparent where the SVG is). */
export function png(svg: string, width?: number): Buffer {
  return new Resvg(svg, { fitTo: width ? { mode: "width", value: width } : { mode: "original" }, background: "rgba(0,0,0,0)" }).render().asPng();
}

export const VARIANTS: LogoVariant[] = ["primary", "dark", "icon", "mono-black", "mono-white"];
const VARIANT_FILE: Record<LogoVariant, string> = { primary: "logo-primary", dark: "logo-for-dark-backgrounds", icon: "logo-icon", "mono-black": "logo-black", "mono-white": "logo-white" };

/** The whole brand kit as a ZIP. */
export function brandKitZip(src: BrandSource, logoPngUrl: string): Uint8Array {
  const c = src.config;
  const files: Record<string, Uint8Array> = {};
  for (const v of VARIANTS) {
    const d = drawLogo(c, v);
    files[`01 Logos/SVG/${VARIANT_FILE[v]}.svg`] = strToU8(d.svg);
    files[`01 Logos/PNG/${VARIANT_FILE[v]}.png`] = png(d.svg, v === "icon" ? 1024 : 2000);
  }
  files["01 Logos/clear-space.png"] = png(clearSpaceSvg(c), 1600);
  for (const t of TEMPLATES) {
    const s = templateSvg(src, t.id);
    files[`03 Templates/${t.name.replace(/,/g, "")}.png`] = png(s, t.w);
    files[`03 Templates/SVG/${t.name.replace(/,/g, "")}.svg`] = strToU8(s);
  }
  const sig = signatureHtml(src, logoPngUrl);
  files["03 Templates/Email signature.html"] = strToU8(`<!doctype html><meta charset="utf-8"><title>Email signature</title><p style="font-family:Arial;color:#555">Select everything below, copy, and paste it into your email app's signature settings.</p><hr>${sig}`);
  for (const id of iconLibrary(src.industry)) {
    files[`04 Icons/${id}.svg`] = strToU8(iconSvg(id, c.primary));
    files[`04 Icons/PNG/${id}.png`] = png(iconSvg(id, c.primary, 256));
  }
  for (const d of DONTS) files[`05 Do and don't/dont-${d.id}.png`] = png(dontSvg(c, d.id), 960);
  files["02 Colors and fonts/README.txt"] = strToU8(guideText(src));
  return zipSync(files, { level: 6 });
}

function guideText(src: BrandSource): string {
  const c = src.config;
  return [
    `${src.name} brand guide`,
    "",
    `Colors`,
    `  Primary  ${c.primary}`,
    `  Accent   ${c.accent}`,
    `  Ink      ${c.ink}`,
    "",
    "Open your brand kit page for CMYK values, approved color pairs, fonts, voice and rules:",
    src.sample ? "https://mysitezero.com/brand-kit-sample" : "https://mysitezero.com/dashboard/brand-kit",
  ].join("\n");
}

/** Logo variant on a background, for previews. */
export const previewSvg = (src: BrandSource, v: LogoVariant, bg: string) => onBackground(drawLogo(src.config, v), bg, 36).svg;
