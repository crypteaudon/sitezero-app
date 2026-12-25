import type { ComponentType } from "react";
import { CraftLayout } from "./craft";
import { EstateLayout } from "./estate";
import { PlannerLayout } from "./planner";
import { EditorialLayout, type LayoutName, type LayoutProps, PhotoLayout, SplitLayout } from "./layouts";

export const LAYOUTS: Record<LayoutName, ComponentType<LayoutProps>> = {
  split: SplitLayout,
  photo: PhotoLayout,
  editorial: EditorialLayout,
  craft: CraftLayout,
  estate: EstateLayout,
  planner: PlannerLayout,
};
