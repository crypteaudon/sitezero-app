import type { ComponentType } from "react";
import type { Industry, Site } from "@/lib/types";
import ElectricalTemplate from "./electrical";
import HvacTemplate from "./hvac";
import PestControlTemplate from "./pest-control";
import PlumbingTemplate from "./plumbing";
import RoofingTemplate from "./roofing";

/** One template per industry. Add a new industry here and in lib/industries.ts. */
export const TEMPLATES: Record<Industry, ComponentType<{ site: Site }>> = {
  hvac: HvacTemplate,
  plumbing: PlumbingTemplate,
  roofing: RoofingTemplate,
  electrical: ElectricalTemplate,
  "pest-control": PestControlTemplate,
};
