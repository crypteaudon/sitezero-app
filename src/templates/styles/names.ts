import type { LayoutName } from "./layouts";

/** What owners and visitors call each design. Shared by the Examples page and the dashboard. */
export const DESIGN_NAMES: Record<LayoutName | "bespoke", string> = {
  bespoke: "Signature",
  split: "Bright",
  photo: "Photo-led",
  editorial: "Bold type",
  craft: "Craft",
  estate: "Estate",
  planner: "Planner",
};
