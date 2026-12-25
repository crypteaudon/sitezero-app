import type { Industry } from "@/lib/types";
import type { Theme } from "../kit";
import type { LayoutName, TradeCopy } from "./layouts";
import {
  CarpetSignature,
  CleaningSignature,
  DecksSignature,
  FencingSignature,
  FlooringSignature,
  GarageDoorsSignature,
  HandymanSignature,
  JunkSignature,
  LandscapingSignature,
  PaintingSignature,
  PressureSignature,
  RemodelingSignature,
  TreeSignature,
} from "./signatures";
import { theme } from "./themes";

/** A style is a layout family plus a theme. "bespoke" means the trade's hand-built template. */
export type StyleDef = { layout: "bespoke" } | { layout: LayoutName; theme: Theme };

export interface TradeStyles {
  copy: TradeCopy;
  /** Three or more styles per trade */
  styles: StyleDef[];
}

const BESPOKE: StyleDef = { layout: "bespoke" };
const place = (city: string | undefined, fallback: string) => (city ? city : fallback);
const ESTIMATE_STEPS = [
  { title: "Tell us about the project", body: "Call or send a request with a few details, and photos if you have them." },
  { title: "We take a look", body: "We'll come out, measure and talk through options with you." },
  { title: "Get to work", body: "Once you're happy with the plan, we schedule the work." },
];

export const TRADE_STYLES: Record<Industry, TradeStyles> = {
  // ---- Launch trades: style 0 is the hand-built template ----
  hvac: {
    copy: {
      urgent: true,
      cta: "Book service",
      headline: (c) => `Heating and cooling for ${place(c, "your home")}, done right.`,
      sub: "Repairs, tune-ups and new systems, with someone who explains what's going on.",
      servicesTitle: "Heating & cooling services",
      servicesIntro: "From a quick repair to a whole new system.",
      contactTitle: "Request service",
      contactIntro: "Tell us what your system is doing and we'll get back to you.",
    },
    styles: [
      BESPOKE,
      { layout: "photo", theme: theme("urbanist", { bg: "#FFFFFF", ink: "#0C1D33", primary: "#1E6BFF", accent: "#FF8A3D", dark: "#0C1D33" }, "20px") },
      { layout: "editorial", theme: theme("epilogue", { bg: "#F3F7FB", ink: "#0B2135", primary: "#E4572E", accent: "#2E8BC0", dark: "#0B2135" }, "8px") },
      { layout: "craft", theme: theme("bitter", { bg: "#EEF4FA", ink: "#10243A", primary: "#E4572E", accent: "#3D8BD9" }, "18px") },
      { layout: "planner", theme: theme("rubik", { bg: "#EEF3FF", ink: "#0B1B3A", primary: "#FF5A36", accent: "#2F6BFF", dark: "#0B1B3A" }, "24px") },
    ],
  },
  plumbing: {
    copy: {
      urgent: true,
      cta: "Request a plumber",
      headline: (c) => `${c ? `${c}'s` : "Your"} plumber for leaks, clogs and the rest.`,
      sub: "Call and talk to someone who can help, from a dripping faucet to a new water heater.",
      servicesTitle: "Plumbing services",
      servicesIntro: "Repairs, replacements and installs throughout the house.",
      contactTitle: "Request a plumber",
      contactIntro: "Tell us what's leaking, clogged or broken and we'll get back to you.",
    },
    styles: [
      BESPOKE,
      { layout: "editorial", theme: theme("youngSerif", { bg: "#F4F8F8", ink: "#0F2E33", primary: "#B8642E", accent: "#2A9D8F", dark: "#0F2E33" }, "10px") },
      { layout: "split", theme: theme("lexend", { bg: "#FFFFFF", ink: "#0E1E3A", primary: "#0077C8", accent: "#5CE1E6" }, "16px") },
      { layout: "craft", theme: theme("zilla", { bg: "#EAF4F4", ink: "#0E2C30", primary: "#0F7C8C", accent: "#C9743A" }, "18px") },
      { layout: "planner", theme: theme("albert", { bg: "#EAF6F8", ink: "#062A33", primary: "#0A84A8", accent: "#FFB020", dark: "#062A33" }, "22px") },
    ],
  },
  roofing: {
    copy: {
      cta: "Get an inspection",
      headline: (c) => `A roof ${c ? `${c} homeowners` : "you"} can stop worrying about.`,
      sub: "Inspections, repairs and full replacements, explained in plain terms.",
      servicesTitle: "Roofing services",
      servicesIntro: "From a few missing shingles to a whole new roof.",
      contactTitle: "Request an inspection",
      contactIntro: "Tell us what you're seeing and we'll set up a time to take a look.",
      steps: ESTIMATE_STEPS,
    },
    styles: [
      BESPOKE,
      { layout: "editorial", theme: theme("oswald", { bg: "#F4F4F2", ink: "#1B1D21", primary: "#D62828", accent: "#C25E00", dark: "#1B1D21" }, "4px") },
      { layout: "split", theme: theme("albert", { bg: "#FFFFFF", ink: "#1E293B", primary: "#334155", accent: "#F59E0B" }, "12px") },
      { layout: "craft", theme: theme("robotoSlab", { bg: "#F1F1EF", ink: "#202124", primary: "#B23A2A", accent: "#4A5560" }, "18px") },
      { layout: "planner", theme: theme("sora", { bg: "#F3F1EC", ink: "#1C1B1A", primary: "#C2410C", accent: "#1F4E79", dark: "#1C1B1A" }, "14px") },
    ],
  },
  electrical: {
    copy: {
      urgent: true,
      cta: "Book an electrician",
      headline: (c) => `Electrical work for ${place(c, "your home")}, done safely.`,
      sub: "Repairs, panel upgrades, lighting and EV chargers.",
      servicesTitle: "Electrical services",
      servicesIntro: "Small fixes and big upgrades.",
      contactTitle: "Book an electrician",
      contactIntro: "Tell us what's going on and we'll get back to you.",
    },
    styles: [
      BESPOKE,
      { layout: "photo", theme: theme("barlowCondensed", { bg: "#FFFFFF", ink: "#121212", primary: "#FFC300", accent: "#A87400", dark: "#121212" }, "6px") },
      { layout: "editorial", theme: theme("spaceGrotesk", { bg: "#F5F6F8", ink: "#101828", primary: "#3654FF", accent: "#FFB703", dark: "#101828" }, "10px") },
      { layout: "craft", theme: theme("arvo", { bg: "#F4F4F0", ink: "#16161A", primary: "#F2C230", accent: "#2B2BD9" }, "18px") },
      { layout: "planner", theme: theme("outfit", { bg: "#F7F6EE", ink: "#14120B", primary: "#3F3CF0", accent: "#FFD23F", dark: "#14120B" }, "20px") },
    ],
  },
  "pest-control": {
    copy: {
      cta: "Book an inspection",
      headline: (c) => `Keep pests out of ${c ? `your ${c} home` : "your home"}.`,
      sub: "Ants, roaches, rodents, termites and more, with treatments explained before we start.",
      servicesTitle: "Pest control services",
      servicesIntro: "One-time treatments and ongoing protection.",
      contactTitle: "Schedule a visit",
      contactIntro: "Tell us what you're seeing and we'll get back to you.",
      needs: ["Ants", "Roaches", "Rodents", "Termites", "Mosquitoes"],
      ask: { label: "How soon?", options: ["Right away", "This week", "Ongoing protection"] },
    },
    styles: [
      BESPOKE,
      { layout: "editorial", theme: theme("redHat", { bg: "#F2F6F1", ink: "#14281D", primary: "#2D6A4F", accent: "#6A994E", dark: "#14281D" }, "18px") },
      { layout: "photo", theme: theme("chivo", { bg: "#FFFFFF", ink: "#1F2A1C", primary: "#C9A227", accent: "#6A994E", dark: "#1F2A1C" }, "8px") },
      { layout: "craft", theme: theme("alegreya", { bg: "#EFF4EA", ink: "#1D2A17", primary: "#4E7D2C", accent: "#C79A2B" }, "18px") },
      { layout: "planner", theme: theme("fraunces", { bg: "#F1F5EE", ink: "#13281C", primary: "#1F7A4D", accent: "#E9B949", dark: "#13281C" }, "22px") },
    ],
  },

  // ---- New trades ----
  painting: {
    copy: {
      cta: "Get an estimate",
      headline: (c) => `Fresh paint for ${place(c, "your home")}, inside and out.`,
      sub: "Interior and exterior painting with the prep done properly and the mess cleaned up.",
      servicesTitle: "Painting services",
      servicesIntro: "Rooms, exteriors, cabinets and everything in between.",
      contactTitle: "Get an estimate",
      contactIntro: "Tell us which rooms or surfaces you'd like painted and we'll get back to you.",
      steps: ESTIMATE_STEPS,
      signature: PaintingSignature,
    },
    styles: [
      { layout: "split", theme: theme("bricolage", { bg: "#FFFFFF", ink: "#16181D", primary: "#2E4BFF", accent: "#FF7A59" }, "18px") },
      { layout: "editorial", theme: theme("instrument", { bg: "#EEF2EC", ink: "#1D2B22", primary: "#6B2D5C", accent: "#D8A31A", dark: "#1D2B22" }, "6px") },
      { layout: "photo", theme: theme("redHat", { bg: "#FFFFFF", ink: "#14213D", primary: "#F2B33D", accent: "#4F6DF5", dark: "#14213D" }, "12px") },
      { layout: "craft", theme: theme("zilla", { bg: "#F5F0F6", ink: "#24182C", primary: "#7A3FA0", accent: "#F0A93B" }, "18px") },
      { layout: "planner", theme: theme("lexend", { bg: "#FBF6F1", ink: "#231A2E", primary: "#E0573A", accent: "#5B4BDB", dark: "#231A2E" }, "22px") },
    ],
  },
  decks: {
    copy: {
      cta: "Plan my deck",
      headline: (c) => `Decks and porches built for ${c ? `${c} backyards` : "your backyard"}.`,
      sub: "New decks, screened porches and repairs, built to be used for years.",
      servicesTitle: "Outdoor living",
      servicesIntro: "Decks, porches, covers and repairs.",
      contactTitle: "Start your project",
      contactIntro: "Tell us what you have in mind and we'll set up a time to see the space.",
      steps: ESTIMATE_STEPS,
      signature: DecksSignature,
    },
    styles: [
      { layout: "photo", theme: theme("barlowCondensed", { bg: "#FFFFFF", ink: "#1E1A16", primary: "#C46A2B", accent: "#3E6B48", dark: "#1E1A16" }, "6px") },
      { layout: "split", theme: theme("fraunces", { bg: "#FFFFFF", ink: "#22301F", primary: "#2F5D3A", accent: "#D9A066" }, "16px") },
      { layout: "editorial", theme: theme("epilogue", { bg: "#F2F1EE", ink: "#2A2018", primary: "#7A4A26", accent: "#C98A4B", dark: "#2A2018" }, "4px") },
      { layout: "craft", theme: theme("bitter", { bg: "#F3EEE8", ink: "#2B2119", primary: "#8A4E25", accent: "#47704C" }, "18px") },
      { layout: "estate", theme: theme("cormorant", { bg: "#F6F4F0", ink: "#2A2119", primary: "#3B2A20", accent: "#8E6B45", dark: "#2A2119" }, "0px") },
      { layout: "planner", theme: theme("rubik", { bg: "#F7F1EA", ink: "#2A1E15", primary: "#B5542A", accent: "#3E6B48", dark: "#2A1E15" }, "18px") },
    ],
  },
  remodeling: {
    copy: {
      cta: "Start a project",
      headline: (c) => `Kitchens, baths and basements, remodeled${c ? ` in ${c}` : ""}.`,
      sub: "From the first walkthrough to the final punch list, with a plan you can see before work starts.",
      servicesTitle: "Remodeling",
      servicesIntro: "The rooms people remodel most, and help planning them.",
      contactTitle: "Tell us about your project",
      contactIntro: "Which room, what's not working, and what you'd like it to be. We'll get back to you.",
      steps: ESTIMATE_STEPS,
      signature: RemodelingSignature,
    },
    styles: [
      { layout: "editorial", theme: theme("playfair", { bg: "#FAFAF7", ink: "#1B1B1B", primary: "#1F3B57", accent: "#B08D57", dark: "#1B1B1B" }, "4px") },
      { layout: "split", theme: theme("jakarta", { bg: "#FFFFFF", ink: "#172033", primary: "#3B5BDB", accent: "#F59F00" }, "16px") },
      { layout: "photo", theme: theme("instrument", { bg: "#FFFFFF", ink: "#2B211C", primary: "#8A5A44", accent: "#C9A27E", dark: "#2B211C" }, "8px") },
      { layout: "craft", theme: theme("robotoSlab", { bg: "#F2F3F5", ink: "#1C2330", primary: "#2F4A7A", accent: "#C48A3A" }, "18px") },
      { layout: "estate", theme: theme("cormorant", { bg: "#F7F6F3", ink: "#1E2227", primary: "#1F2A36", accent: "#A88A5A", dark: "#1E2227" }, "0px") },
      { layout: "planner", theme: theme("fraunces", { bg: "#F6F3EE", ink: "#1E2328", primary: "#2E5BBA", accent: "#C98A4B", dark: "#1E2328" }, "16px") },
    ],
  },
  landscaping: {
    copy: {
      cta: "Get a quote",
      headline: (c) => `A yard you'll want to spend time in${c ? `, right here in ${c}` : ""}.`,
      sub: "Lawn care, planting, patios and seasonal cleanups.",
      servicesTitle: "Landscaping services",
      servicesIntro: "Regular care and one-time projects.",
      contactTitle: "Get a quote",
      contactIntro: "Tell us about your yard and what you'd like done.",
      steps: ESTIMATE_STEPS,
      signature: LandscapingSignature,
      ask: { label: "What are you after?", options: ["One-time project", "Regular care", "Just getting ideas"] },
    },
    styles: [
      { layout: "split", theme: theme("outfit", { bg: "#FBFDF8", ink: "#17301C", primary: "#2E7D32", accent: "#F4A51C" }, "22px") },
      { layout: "photo", theme: theme("fraunces", { bg: "#FFFFFF", ink: "#132A1A", primary: "#A4C639", accent: "#E9C46A", dark: "#132A1A" }, "12px") },
      { layout: "editorial", theme: theme("youngSerif", { bg: "#F1F5EC", ink: "#1F2D16", primary: "#3F6B2A", accent: "#D9822B", dark: "#1F2D16" }, "8px") },
      { layout: "craft", theme: theme("alegreya", { bg: "#EEF2E6", ink: "#1F2D17", primary: "#3D6B26", accent: "#D9922E" }, "18px") },
      { layout: "estate", theme: theme("cormorant", { bg: "#F6F6F1", ink: "#1C2A20", primary: "#1F3A2B", accent: "#9A7B4F", dark: "#1C2A20" }, "0px") },
      { layout: "planner", theme: theme("bricolage", { bg: "#F2F6EC", ink: "#16281A", primary: "#2F7A3B", accent: "#E3B23C", dark: "#16281A" }, "24px") },
    ],
  },
  "garage-doors": {
    copy: {
      urgent: true,
      cta: "Book a repair",
      headline: (c) => `Garage door stuck? ${c ? `${c}, we` : "We"} can help.`,
      sub: "Spring and opener repairs, off-track doors and new door installs.",
      servicesTitle: "Garage door services",
      servicesIntro: "Repairs, tune-ups and new doors.",
      contactTitle: "Book a repair",
      contactIntro: "Tell us what the door is doing and we'll get back to you.",
      signature: GarageDoorsSignature,
    },
    styles: [
      { layout: "split", theme: theme("sora", { bg: "#FFFFFF", ink: "#111827", primary: "#E4572E", accent: "#2563EB" }, "14px") },
      { layout: "photo", theme: theme("bebas", { bg: "#FFFFFF", ink: "#16181B", primary: "#F2C230", accent: "#A9770B", dark: "#16181B" }, "4px") },
      { layout: "editorial", theme: theme("redHat", { bg: "#F4F6F6", ink: "#10201F", primary: "#0F766E", accent: "#F97316", dark: "#10201F" }, "10px") },
      { layout: "craft", theme: theme("arvo", { bg: "#EFF2F4", ink: "#121A22", primary: "#D9482B", accent: "#33536E" }, "18px") },
      { layout: "planner", theme: theme("albert", { bg: "#F2F4F7", ink: "#101826", primary: "#E8492A", accent: "#2E6BE6", dark: "#101826" }, "18px") },
    ],
  },
  flooring: {
    copy: {
      cta: "Get an estimate",
      headline: (c) => `New floors for ${c ? `${c} homes` : "your home"}, start to finish.`,
      sub: "Hardwood, vinyl, tile, carpet and laminate, measured, installed and finished.",
      servicesTitle: "Flooring",
      servicesIntro: "Every major material, plus repairs and refinishing.",
      contactTitle: "Get an estimate",
      contactIntro: "Tell us which rooms and what you're thinking, and we'll set up a time to measure.",
      steps: ESTIMATE_STEPS,
      signature: FlooringSignature,
    },
    styles: [
      { layout: "editorial", theme: theme("fraunces", { bg: "#F5F5F2", ink: "#2A211B", primary: "#7A4B2A", accent: "#C2A878", dark: "#2A211B" }, "4px") },
      { layout: "split", theme: theme("albert", { bg: "#FFFFFF", ink: "#1E2329", primary: "#8B5E34", accent: "#355C7D" }, "14px") },
      { layout: "photo", theme: theme("instrument", { bg: "#FFFFFF", ink: "#221A14", primary: "#D4A373", accent: "#A3B18A", dark: "#221A14" }, "8px") },
      { layout: "craft", theme: theme("zilla", { bg: "#F4EFE9", ink: "#2A1F17", primary: "#6E4426", accent: "#9DAA8B" }, "18px") },
      { layout: "estate", theme: theme("cormorant", { bg: "#F5F4F1", ink: "#262626", primary: "#2B2B2B", accent: "#A07A50", dark: "#262626" }, "0px") },
      { layout: "planner", theme: theme("youngSerif", { bg: "#F7F2EB", ink: "#2A2018", primary: "#9A5B2E", accent: "#2F5D62", dark: "#2A2018" }, "16px") },
    ],
  },
  handyman: {
    copy: {
      cta: "Send your list",
      headline: (c) => `${c ? `${c}'s` : "Your"} go-to for the jobs on your list.`,
      sub: "Repairs, mounting, assembly and fixes, big or small.",
      servicesTitle: "What we can help with",
      servicesIntro: "The small jobs that pile up around the house.",
      contactTitle: "Send us your list",
      contactIntro: "List the jobs you need done and we'll get back to you.",
      signature: HandymanSignature,
      ask: { label: "How soon?", options: ["This week", "In the next few weeks", "Flexible"] },
    },
    styles: [
      { layout: "split", theme: theme("chivo", { bg: "#FFFFFF", ink: "#1C1C1C", primary: "#F25C05", accent: "#1E3A8A" }, "10px") },
      { layout: "photo", theme: theme("oswald", { bg: "#FFFFFF", ink: "#17191C", primary: "#FFB000", accent: "#B86E00", dark: "#17191C" }, "4px") },
      { layout: "editorial", theme: theme("bricolage", { bg: "#EEF3F8", ink: "#0F1B2D", primary: "#1D4ED8", accent: "#F59E0B", dark: "#0F1B2D" }, "12px") },
      { layout: "craft", theme: theme("robotoSlab", { bg: "#FFF6E8", ink: "#1E1E1E", primary: "#E2621B", accent: "#24467F" }, "18px") },
      { layout: "planner", theme: theme("jakarta", { bg: "#FFF6EC", ink: "#1D1A16", primary: "#E25A13", accent: "#2D5BD7", dark: "#1D1A16" }, "22px") },
    ],
  },
  cleaning: {
    copy: {
      cta: "Book a cleaning",
      headline: (c) => `Come home to a clean house${c ? ` in ${c}` : ""}.`,
      sub: "Regular, deep and move-out cleaning, on a schedule that works for you.",
      servicesTitle: "Cleaning services",
      servicesIntro: "One-time cleans and regular visits.",
      contactTitle: "Book a cleaning",
      contactIntro: "Tell us about your home and how often you'd like us to come.",
      signature: CleaningSignature,
      needs: ["Regular cleaning", "Deep clean", "Moving in or out", "Guests coming"],
      ask: { label: "How often?", options: ["Weekly", "Every 2 weeks", "Monthly", "Just once"] },
    },
    styles: [
      { layout: "split", theme: theme("urbanist", { bg: "#FFFFFF", ink: "#0F2A43", primary: "#0F9E8E", accent: "#FDBA74" }, "24px") },
      { layout: "editorial", theme: theme("instrument", { bg: "#F2F7FA", ink: "#12303F", primary: "#2B7A8C", accent: "#E9A3B1", dark: "#12303F" }, "8px") },
      { layout: "photo", theme: theme("lexend", { bg: "#FFFFFF", ink: "#0C2233", primary: "#38BDF8", accent: "#A7F3D0", dark: "#0C2233" }, "16px") },
      { layout: "craft", theme: theme("bitter", { bg: "#EEF7F6", ink: "#102C33", primary: "#138D80", accent: "#F28FAD" }, "18px") },
      { layout: "planner", theme: theme("outfit", { bg: "#EFF8F6", ink: "#0C3B36", primary: "#12A28F", accent: "#FFD84D", dark: "#0C3B36" }, "26px") },
    ],
  },
  "carpet-cleaning": {
    copy: {
      cta: "Book a cleaning",
      headline: (c) => `Carpets and rugs, deep cleaned${c ? ` across ${c}` : ""}.`,
      sub: "Carpet, rugs, upholstery and the spots you've given up on.",
      servicesTitle: "Cleaning services",
      servicesIntro: "Carpet, rugs, furniture and tile.",
      contactTitle: "Book a cleaning",
      contactIntro: "Tell us which rooms and what needs attention, and we'll get back to you.",
      signature: CarpetSignature,
      needs: ["Whole home", "A few rooms", "Rugs", "Upholstery", "Stains or odors"],
      ask: { label: "How soon?", options: ["This week", "In the next few weeks", "Flexible"] },
    },
    styles: [
      { layout: "split", theme: theme("lexend", { bg: "#FFFFFF", ink: "#1F2340", primary: "#5B5BD6", accent: "#34D399" }, "20px") },
      { layout: "photo", theme: theme("redHat", { bg: "#FFFFFF", ink: "#151A33", primary: "#60A5FA", accent: "#F9A8D4", dark: "#151A33" }, "12px") },
      { layout: "editorial", theme: theme("playfair", { bg: "#F4F1F8", ink: "#231B33", primary: "#6D28D9", accent: "#F59E0B", dark: "#231B33" }, "6px") },
      { layout: "craft", theme: theme("alegreya", { bg: "#F1F0F8", ink: "#1E1D3A", primary: "#4C48C7", accent: "#2EB67D" }, "18px") },
      { layout: "planner", theme: theme("jakarta", { bg: "#F3F2FB", ink: "#1C1A3A", primary: "#5146E5", accent: "#F5A623", dark: "#1C1A3A" }, "24px") },
    ],
  },
  "junk-removal": {
    copy: {
      cta: "Book a pickup",
      headline: (c) => `Clear the clutter${c ? ` in ${c}` : ""}. We'll do the lifting.`,
      sub: "Furniture, appliances, cleanouts and debris, with the lifting done for you.",
      servicesTitle: "What we haul",
      servicesIntro: "Single items, whole rooms and everything in between.",
      contactTitle: "Get a quote",
      contactIntro: "Describe what's going, or mention you have photos, and we'll get back to you.",
      signature: JunkSignature,
      needs: ["Moving out", "Garage or basement", "Estate cleanout", "Renovation debris", "A few big items"],
      ask: { label: "How soon?", options: ["This week", "In the next few weeks", "Just getting a price"] },
    },
    styles: [
      { layout: "photo", theme: theme("bebas", { bg: "#FFFFFF", ink: "#141614", primary: "#22C55E", accent: "#15803D", dark: "#141614" }, "6px") },
      { layout: "split", theme: theme("unbounded", { bg: "#FFFFFF", ink: "#111111", primary: "#16A34A", accent: "#FACC15" }, "16px") },
      { layout: "editorial", theme: theme("chivo", { bg: "#F2F2EE", ink: "#1A1A17", primary: "#EA580C", accent: "#15803D", dark: "#1A1A17" }, "4px") },
      { layout: "craft", theme: theme("arvo", { bg: "#EEF5EC", ink: "#151B13", primary: "#2E8B3D", accent: "#F2B705" }, "18px") },
      { layout: "planner", theme: theme("rubik", { bg: "#F1F7EE", ink: "#102414", primary: "#1FA34A", accent: "#FF8A00", dark: "#102414" }, "22px") },
    ],
  },
  "tree-service": {
    copy: {
      cta: "Get an estimate",
      headline: (c) => `Tree trimming and removal${c ? ` in ${c}` : ""}, done carefully.`,
      sub: "Pruning, removals, stump grinding and storm cleanup around homes and roofs.",
      servicesTitle: "Tree services",
      servicesIntro: "Care for healthy trees and safe removal of the rest.",
      contactTitle: "Get an estimate",
      contactIntro: "Tell us about the tree and what's worrying you, and we'll come take a look.",
      steps: ESTIMATE_STEPS,
      signature: TreeSignature,
      ask: { label: "How soon?", options: ["It's urgent", "This month", "Just planning"] },
    },
    styles: [
      { layout: "photo", theme: theme("barlowCondensed", { bg: "#FFFFFF", ink: "#132016", primary: "#84CC16", accent: "#F59E0B", dark: "#132016" }, "6px") },
      { layout: "editorial", theme: theme("fraunces", { bg: "#F3F5EF", ink: "#1C2B1E", primary: "#4D7C0F", accent: "#A0522D", dark: "#1C2B1E" }, "8px") },
      { layout: "split", theme: theme("albert", { bg: "#FFFFFF", ink: "#14231A", primary: "#166534", accent: "#F97316" }, "16px") },
      { layout: "craft", theme: theme("zilla", { bg: "#EDF2E9", ink: "#18241A", primary: "#2F6B2F", accent: "#A35A2A" }, "18px") },
      { layout: "planner", theme: theme("outfit", { bg: "#EFF3EA", ink: "#162414", primary: "#3F7D20", accent: "#D99A2B", dark: "#162414" }, "20px") },
    ],
  },
  "pressure-washing": {
    copy: {
      cta: "Get a quote",
      headline: (c) => `Bring back the color${c ? ` on ${c} homes` : ""}.`,
      sub: "Houses, driveways, decks and patios washed clean of grime, mildew and pollen.",
      servicesTitle: "Washing services",
      servicesIntro: "The right pressure for each surface.",
      contactTitle: "Get a quote",
      contactIntro: "Tell us what you'd like cleaned and we'll get back to you.",
      signature: PressureSignature,
      ask: { label: "How soon?", options: ["This week", "In the next few weeks", "Flexible"] },
    },
    styles: [
      { layout: "split", theme: theme("spaceGrotesk", { bg: "#FFFFFF", ink: "#0B2239", primary: "#0284C7", accent: "#E0A800" }, "14px") },
      { layout: "photo", theme: theme("unbounded", { bg: "#FFFFFF", ink: "#06202B", primary: "#22D3EE", accent: "#0E7490", dark: "#06202B" }, "12px") },
      { layout: "editorial", theme: theme("epilogue", { bg: "#EFF6FB", ink: "#0C2433", primary: "#0E7490", accent: "#F97316", dark: "#0C2433" }, "6px") },
      { layout: "craft", theme: theme("robotoSlab", { bg: "#EAF4FB", ink: "#0B2233", primary: "#0B79C0", accent: "#F2B705" }, "18px") },
      { layout: "planner", theme: theme("lexend", { bg: "#EEF6FC", ink: "#0B2236", primary: "#0A7CC4", accent: "#FF7A1A", dark: "#0B2236" }, "24px") },
    ],
  },
  fencing: {
    copy: {
      cta: "Get an estimate",
      headline: (c) => `Fences built for ${c ? `${c} yards` : "your yard"}, post by post.`,
      sub: "Wood, vinyl, aluminum and chain link, plus gates and repairs.",
      servicesTitle: "Fencing",
      servicesIntro: "New fences, gates and repairs.",
      contactTitle: "Get an estimate",
      contactIntro: "Tell us about the yard and what the fence needs to do, and we'll set up a time to measure.",
      steps: ESTIMATE_STEPS,
      signature: FencingSignature,
    },
    styles: [
      { layout: "editorial", theme: theme("rubik", { bg: "#F6F6F3", ink: "#23201C", primary: "#8C5A2B", accent: "#2F6B4F", dark: "#23201C" }, "4px") },
      { layout: "split", theme: theme("jakarta", { bg: "#FFFFFF", ink: "#1C2418", primary: "#3F6212", accent: "#D97706" }, "14px") },
      { layout: "photo", theme: theme("oswald", { bg: "#FFFFFF", ink: "#1D1A16", primary: "#E0B75A", accent: "#8E6A1E", dark: "#1D1A16" }, "6px") },
      { layout: "craft", theme: theme("bitter", { bg: "#F1F0EA", ink: "#23211C", primary: "#5E7A2E", accent: "#8C5A2B" }, "18px") },
      { layout: "planner", theme: theme("albert", { bg: "#F4F2EC", ink: "#1F2318", primary: "#4F6B2A", accent: "#B07A3A", dark: "#1F2318" }, "16px") },
    ],
  },
};

/** The style a site uses: the owner's choice if set, otherwise a stable pick from the slug. */
export function resolveStyle(slug: string, chosen: number | undefined, count: number): number {
  if (chosen !== undefined && Number.isInteger(chosen) && chosen >= 0 && chosen < count) return chosen;
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % count;
}
