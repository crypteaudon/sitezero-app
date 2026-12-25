import { cacheLife } from "next/cache";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import type { Industry, ServiceItem, Site } from "@/lib/types";

/** The current month (0-11). Cached for a day so pages can stay pre-rendered. */
export async function currentMonth(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getMonth();
}

/**
 * Services that fit the season move to the front. Only the order changes: nothing is added,
 * removed or reworded. Months are for the US, where all our customers are.
 */
const IN_SEASON: Partial<Record<Industry, (month: number) => RegExp | null>> = {
  hvac: (m) => (m >= 4 && m <= 8 ? /\bac\b|a\/c|air condition|cool/i : m >= 10 || m <= 2 ? /heat|furnace|boiler/i : /tune|maintenance/i),
  landscaping: (m) =>
    m >= 2 && m <= 4
      ? /plant|mulch|sod|clean|design/i
      : m >= 5 && m <= 7
        ? /lawn|mow|irrigat|sprinkler/i
        : m >= 8 && m <= 10
          ? /clean|leaf|leaves|aerat|seed/i
          : /hardscape|patio|light|design|snow/i,
  "pest-control": (m) => (m >= 4 && m <= 8 ? /mosquito|\bants?\b|termite/i : m >= 10 || m <= 1 ? /rodent|mice|\brats?\b/i : null),
  "pressure-washing": (m) => (m >= 2 && m <= 5 ? /house|deck|patio/i : null),
  "tree-service": (m) => (m >= 10 || m <= 2 ? /prun|trim/i : null),
  roofing: (m) => (m >= 2 && m <= 8 ? /storm|repair|inspect/i : null),
};

export function seasonalServices(industry: Industry, services: ServiceItem[], month: number): ServiceItem[] {
  const re = IN_SEASON[industry]?.(month);
  if (!re) return services;
  // Stable: in-season services first, each group keeps its original order.
  return [...services.filter((s) => re.test(s.title)), ...services.filter((s) => !re.test(s.title))];
}

/** The site with its services in seasonal order (filling in the trade defaults if it has none). */
export function withSeasonalServices(site: Site, month: number): Site {
  const services = site.content.services?.length ? site.content.services : INDUSTRY_PROFILES[site.industry].defaultServices;
  const ordered = seasonalServices(site.industry, services, month);
  if (ordered.every((s, i) => s === services[i])) return site;
  return { ...site, content: { ...site.content, services: ordered } };
}
