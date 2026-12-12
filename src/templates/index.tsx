import type { ComponentType } from "react";
import type { Industry, Site } from "@/lib/types";
import ElectricalTemplate from "./electrical";
import HvacTemplate from "./hvac";
import PestControlTemplate from "./pest-control";
import PlumbingTemplate from "./plumbing";
import RoofingTemplate from "./roofing";
import { LAYOUTS } from "./styles/layouts";
import { resolveStyle, TRADE_STYLES } from "./styles/trades";

/** Hand-built templates for the launch trades. Each is style 0 of its trade. */
const BESPOKE: Partial<Record<Industry, ComponentType<{ site: Site }>>> = {
  hvac: HvacTemplate,
  plumbing: PlumbingTemplate,
  roofing: RoofingTemplate,
  electrical: ElectricalTemplate,
  "pest-control": PestControlTemplate,
};

/**
 * Every trade has three styles, so neighboring businesses in the same trade usually get
 * different designs. Add a new trade in lib/industries.ts, lib/stock.ts and styles/trades.ts.
 */
export function SiteTemplate({ site }: { site: Site }) {
  const trade = TRADE_STYLES[site.industry];
  const style = trade.styles[resolveStyle(site.slug, site.content.style)];
  if (style.layout === "bespoke") {
    // Only trades listed in BESPOKE use "bespoke" in styles/trades.ts.
    const Bespoke = BESPOKE[site.industry]!;
    return <Bespoke site={site} />;
  }
  const Layout = LAYOUTS[style.layout];
  return <Layout site={site} theme={style.theme} copy={trade.copy} />;
}
