import type { ComponentType } from "react";
import type { Industry, Site } from "@/lib/types";
import ElectricalTemplate, { theme as electricalTheme } from "./electrical";
import HvacTemplate, { theme as hvacTheme } from "./hvac";
import type { Theme } from "./kit";
import PestControlTemplate, { theme as pestTheme } from "./pest-control";
import PlumbingTemplate, { theme as plumbingTheme } from "./plumbing";
import RoofingTemplate, { theme as roofingTheme } from "./roofing";
import { LAYOUTS } from "./styles/registry";
import { currentMonth, withSeasonalServices } from "./seasonal";
import { resolveStyle, TRADE_STYLES } from "./styles/trades";

/** Hand-built templates for the launch trades. Each is style 0 of its trade. */
const BESPOKE: Partial<Record<Industry, ComponentType<{ site: Site }>>> = {
  hvac: HvacTemplate,
  plumbing: PlumbingTemplate,
  roofing: RoofingTemplate,
  electrical: ElectricalTemplate,
  "pest-control": PestControlTemplate,
};

const BESPOKE_THEMES: Partial<Record<Industry, Theme>> = {
  hvac: hvacTheme,
  plumbing: plumbingTheme,
  roofing: roofingTheme,
  electrical: electricalTheme,
  "pest-control": pestTheme,
};

/** The colors and fonts of the site's chosen style, for its other pages. */
export function siteTheme(site: Site): Theme {
  const styles = TRADE_STYLES[site.industry].styles;
  const style = styles[resolveStyle(site.slug, site.content.style, styles.length)];
  return style.layout === "bespoke" ? BESPOKE_THEMES[site.industry]! : style.theme;
}

/**
 * Every trade has several styles, so neighboring businesses in the same trade usually get
 * different designs. Add a new trade in lib/industries.ts, lib/stock.ts and styles/trades.ts.
 */
export async function SiteTemplate({ site: original }: { site: Site }) {
  // In-season services first (cooling in summer for HVAC, cleanups in fall for landscaping).
  const site = withSeasonalServices(original, await currentMonth());
  const trade = TRADE_STYLES[site.industry];
  const style = trade.styles[resolveStyle(site.slug, site.content.style, trade.styles.length)];
  if (style.layout === "bespoke") {
    // Only trades listed in BESPOKE use "bespoke" in styles/trades.ts.
    const Bespoke = BESPOKE[site.industry]!;
    return <Bespoke site={site} />;
  }
  const Layout = LAYOUTS[style.layout];
  return <Layout site={site} theme={style.theme} copy={trade.copy} />;
}
