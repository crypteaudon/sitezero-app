import type { BrandSource } from "./brand";
import type { LogoConfig } from "./types";

/**
 * Made-up businesses used as examples on the add-ons page and the sample brand kit. Always shown
 * with a "Sample" label. Phone numbers use the 555-01xx range set aside for fiction.
 */
export const SAMPLE_LOGOS: { trade: string; config: LogoConfig }[] = [
  { trade: "Painting", config: { name: "Brushline Painting Co.", type: "combination", style: "modern", face: 0, icon: "roller", shape: "rounded", layout: "inline", upper: true, primary: "#1E3A8A", accent: "#F97316", ink: "#0F172A" } },
  { trade: "Roofing", config: { name: "Summit Ridge Roofing", type: "emblem", style: "rugged", face: 1, icon: "roof", shape: "shield", layout: "inline", upper: true, primary: "#B91C1C", accent: "#374151", ink: "#111827" } },
  { trade: "Landscaping", config: { name: "Greenfield Lawn & Landscape", type: "combination", style: "friendly", face: 0, icon: "leaf", shape: "circle", layout: "stacked", upper: false, primary: "#166534", accent: "#EAB308", ink: "#14251A" } },
  { trade: "Plumbing", config: { name: "Clearline Plumbing", type: "lettermark", style: "classic", face: 0, icon: "drop", shape: "hex", layout: "inline", upper: false, primary: "#0284C7", accent: "#0F2A5A", ink: "#0B1B3F" } },
  { trade: "Electrical", config: { name: "Brightway Electric", type: "wordmark", style: "modern", face: 1, icon: "bolt", shape: "rounded", layout: "inline", upper: false, primary: "#111111", accent: "#FACC15", ink: "#111111" } },
  { trade: "Pest control", config: { name: "Shieldpoint Pest Control", type: "combination", style: "rugged", face: 0, icon: "shield", shape: "shield", layout: "inline", upper: true, primary: "#0F766E", accent: "#FB7185", ink: "#102A28" } },
];

export const SAMPLE_BRAND: BrandSource = {
  slug: "sample",
  name: "Brushline Painting Co.",
  industry: "painting",
  trade: "Painting",
  city: "Smyrna, GA",
  phone: "(555) 010-0142",
  email: "hello@brushline.example",
  website: "https://brushline.example",
  contactName: "Jordan Reyes",
  contactTitle: "Owner",
  config: SAMPLE_LOGOS[0]!.config,
  sample: true,
  photos: [],
  voice: {
    mission: "Give every home a finish the owner is proud of, with a crew they're comfortable having inside.",
    elevatorPitch: "Brushline Painting Co. paints homes inside and out around Smyrna. We walk the job with you, give you a written price before we start, protect your floors and furniture, and leave every room cleaner than we found it.",
    taglines: ["Clean lines. Clean job sites.", "Painted right, the first time.", "Your home, freshly finished."],
    bioShort: "Interior and exterior painting around Smyrna, GA. Written prices, careful prep, clean finish.",
    bioLong: "Brushline Painting Co. handles interior and exterior painting for homeowners around Smyrna, GA. Every job starts with a walk-through and a written price. We cover what needs covering, prep properly so the paint lasts, and clean up each day. Call or request a free estimate on our website.",
    traits: [
      { trait: "Tidy", meaning: "We talk about prep and cleanup as much as paint." },
      { trait: "Clear", meaning: "Plain words, written prices, no surprises." },
      { trait: "Warm", meaning: "Friendly and respectful; we're guests in your home." },
    ],
    dos: ["Say what the customer gets: a clean, lasting finish.", "Mention the walk-through and written price.", "End with one next step: call or request an estimate."],
    donts: ["Don't claim to be the best or cheapest.", "Don't use painter jargon like 'cut in' without explaining it.", "Don't use more than one exclamation point."],
  },
};
