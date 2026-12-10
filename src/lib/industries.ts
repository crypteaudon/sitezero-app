import type { Industry, ServiceItem } from "./types";

export interface IndustryProfile {
  id: Industry;
  label: string;
  /** Words that point to this industry in a business name or Google category */
  keywords: string[];
  /** Google Places types that map to this industry */
  placeTypes: string[];
  defaultServices: ServiceItem[];
  faqs: { q: string; a: string }[];
}

// Default copy is deliberately generic: no years in business, licenses, guarantees,
// stats or testimonials. Previews must never make claims we can't source.
export const INDUSTRY_PROFILES: Record<Industry, IndustryProfile> = {
  hvac: {
    id: "hvac",
    label: "Heating & Air Conditioning",
    keywords: ["hvac", "heating", "cooling", "cool", "air", "air conditioning", "a/c", "furnace", "heat pump", "comfort"],
    placeTypes: ["hvac_contractor"],
    defaultServices: [
      { title: "AC Repair", description: "Diagnosis and repair when your system stops keeping up." },
      { title: "Heating Repair", description: "Furnace and heat pump service when the house won't warm up." },
      { title: "New System Installation", description: "Help choosing and installing a system that fits your home." },
      { title: "Seasonal Tune-Ups", description: "Spring and fall check-ups to keep things running smoothly." },
      { title: "Thermostats", description: "Thermostat replacement and smart thermostat setup." },
      { title: "Indoor Air Quality", description: "Filters, ductwork and airflow questions." },
    ],
    faqs: [
      { q: "How often should my system be serviced?", a: "Most homeowners schedule a check-up once before summer and once before winter. Call us and we'll set up a time that works." },
      { q: "Do you work on all brands?", a: "Tell us the make and model when you call and we'll let you know how we can help." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
  plumbing: {
    id: "plumbing",
    label: "Plumbing",
    keywords: ["plumbing", "plumber", "plumbers", "drain", "drains", "sewer", "rooter", "pipe", "water heater", "leak"],
    placeTypes: ["plumber"],
    defaultServices: [
      { title: "Leak Repair", description: "Finding and fixing leaks before they become water damage." },
      { title: "Drain Cleaning", description: "Clearing slow and clogged drains in kitchens, baths and main lines." },
      { title: "Water Heaters", description: "Repair and replacement for tank and tankless water heaters." },
      { title: "Fixtures", description: "Faucets, toilets, sinks and showers installed or repaired." },
      { title: "Sewer Lines", description: "Inspection and repair of the line from your home to the street." },
      { title: "Repiping", description: "Replacing old or failing pipes throughout the home." },
    ],
    faqs: [
      { q: "What should I do if a pipe bursts?", a: "Shut off the main water valve, then give us a call so we can get someone out to you." },
      { q: "Can you give me a price before you start?", a: "Call us or send a request with a few details and we'll talk through the job with you." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
  roofing: {
    id: "roofing",
    label: "Roofing",
    keywords: ["roof", "roofing", "roofer", "roofers", "gutter", "gutters", "shingle", "storm", "exteriors"],
    placeTypes: ["roofing_contractor"],
    defaultServices: [
      { title: "Roof Inspections", description: "A close look at shingles, flashing and vents so you know where you stand." },
      { title: "Roof Repair", description: "Fixing leaks, missing shingles and damaged flashing." },
      { title: "Roof Replacement", description: "Tear-off and new roof installation from start to clean-up." },
      { title: "Storm Damage", description: "Help after hail and wind, including documenting damage." },
      { title: "Gutters", description: "Gutter installation, repair and guards." },
      { title: "Ventilation", description: "Attic and ridge ventilation to protect your roof." },
    ],
    faqs: [
      { q: "How do I know if I need a new roof?", a: "Missing or curling shingles, leaks and granules in the gutters are common signs. An inspection is the best way to know." },
      { q: "Do you help with insurance claims?", a: "Give us a call and we'll explain how we can help after storm damage." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time." },
    ],
  },
  electrical: {
    id: "electrical",
    label: "Electrical",
    keywords: ["electric", "electrical", "electrician", "electricians", "wiring", "lighting", "generator", "generators"],
    placeTypes: ["electrician"],
    defaultServices: [
      { title: "Electrical Repairs", description: "Tracking down outlets, switches and circuits that aren't working." },
      { title: "Panel Upgrades", description: "Replacing older panels and adding capacity for today's homes." },
      { title: "Lighting", description: "Indoor, outdoor and recessed lighting installed." },
      { title: "EV Chargers", description: "Home charger installation for electric vehicles." },
      { title: "Generators", description: "Standby generator installation and hookups." },
      { title: "Ceiling Fans", description: "New fans installed and old ones replaced." },
    ],
    faqs: [
      { q: "My breaker keeps tripping. What should I do?", a: "A breaker that keeps tripping is a sign something needs a look. Call us and we'll help figure out why." },
      { q: "Can I add an EV charger at home?", a: "Most homes can. We'll check your panel and wiring and talk through the options." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
  "pest-control": {
    id: "pest-control",
    label: "Pest Control",
    keywords: ["pest", "pests", "termite", "termites", "exterminator", "exterminating", "bug", "bugs", "mosquito", "mosquitoes", "rodent", "wildlife"],
    placeTypes: ["pest_control_service"],
    defaultServices: [
      { title: "General Pest Control", description: "Ants, roaches, spiders and other everyday pests." },
      { title: "Termites", description: "Inspections and treatment for termite activity." },
      { title: "Rodents", description: "Finding how mice and rats get in, and keeping them out." },
      { title: "Mosquitoes", description: "Yard treatments so you can enjoy time outside." },
      { title: "Bed Bugs", description: "Inspection and treatment for bed bug problems." },
      { title: "Ongoing Protection", description: "Regular visits to keep pests from coming back." },
    ],
    faqs: [
      { q: "Is treatment safe for kids and pets?", a: "Ask us about the products we use and how to prepare your home before a visit." },
      { q: "How soon can you come out?", a: "Call us and we'll find the earliest time that works for you." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
};

const escape = (k: string) => k.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const MATCHERS = Object.values(INDUSTRY_PROFILES).map((p) => ({
  id: p.id,
  re: new RegExp(`\\b(${p.keywords.map(escape).join("|")})\\b`, "i"),
  types: p.placeTypes,
}));

/**
 * Best guess at the industry. The business name is the strongest signal (Google has no HVAC
 * type and tags many HVAC companies as plumbers or electricians), then what the visitor
 * searched for, then Google's category and types. The visitor can always change it.
 */
export function detectIndustry(input: { types?: string[]; category?: string; name?: string; query?: string }): Industry | null {
  // A name like "Heating, Cooling, Plumbing & Electrical" names several trades; take the first one mentioned.
  for (const text of [input.name, input.query, input.category]) {
    if (!text) continue;
    let best: { id: Industry; at: number } | null = null;
    for (const m of MATCHERS) {
      const hit = m.re.exec(text);
      if (hit && (!best || hit.index < best.at)) best = { id: m.id, at: hit.index };
    }
    if (best) return best.id;
  }
  const types = input.types ?? [];
  for (const m of MATCHERS) if (m.types.some((t) => types.includes(t))) return m.id;
  return null;
}
