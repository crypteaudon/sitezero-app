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
  // Listed before trades whose keywords they overlap ("carpet", "cleaning", "washing"), because
  // detection takes the earliest keyword in the name and the first profile on a tie.
  "carpet-cleaning": {
    id: "carpet-cleaning",
    label: "Carpet Cleaning",
    keywords: ["carpet cleaning", "carpet cleaners", "carpet care", "steam cleaning", "rug cleaning", "upholstery", "chem-dry"],
    placeTypes: ["carpet_cleaning_service"],
    defaultServices: [
      { title: "Carpet Cleaning", description: "Deep cleaning for wall-to-wall carpet in every room." },
      { title: "Area Rugs", description: "Cleaning for area rugs, from everyday runners to delicate pieces." },
      { title: "Upholstery", description: "Sofas, chairs and cushions cleaned and refreshed." },
      { title: "Spot & Stain Treatment", description: "Targeted treatment for spills and high-traffic spots." },
      { title: "Pet Odor", description: "Treatment for pet accidents and the odors they leave behind." },
      { title: "Tile & Grout", description: "Cleaning that brings dull grout lines back." },
    ],
    faqs: [
      { q: "How long does carpet take to dry?", a: "It depends on the carpet and the weather. Ask us when you book and we'll tell you what to expect." },
      { q: "Do I need to move furniture first?", a: "Let us know what's in the room when you call and we'll talk through what to move ahead of time." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
  "pressure-washing": {
    id: "pressure-washing",
    label: "Pressure Washing",
    keywords: ["pressure washing", "pressure wash", "power washing", "power wash", "soft wash", "softwash", "exterior cleaning"],
    placeTypes: [],
    defaultServices: [
      { title: "House Washing", description: "Siding and trim cleaned of dirt, mildew and pollen." },
      { title: "Driveways & Sidewalks", description: "Concrete cleaned of grime, oil and buildup." },
      { title: "Decks & Patios", description: "Wood, composite and pavers washed and brightened." },
      { title: "Roof Soft Washing", description: "Low-pressure cleaning for streaks and growth on roofs." },
      { title: "Fences", description: "Wood and vinyl fences washed back to their color." },
      { title: "Commercial", description: "Storefronts, walkways and parking areas." },
    ],
    faqs: [
      { q: "Is pressure washing safe for my siding?", a: "Different surfaces need different pressure. Tell us what you have and we'll explain how we'd clean it." },
      { q: "Do I need to be home?", a: "Usually not for exterior work, as long as we can reach an outdoor spigot. Ask us when you book." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
  painting: {
    id: "painting",
    label: "Painting",
    keywords: ["painting", "painter", "painters", "paint", "coatings", "drywall"],
    placeTypes: ["painter"],
    defaultServices: [
      { title: "Interior Painting", description: "Walls, ceilings and trim, with furniture and floors protected." },
      { title: "Exterior Painting", description: "Siding, trim, doors and shutters prepped and painted." },
      { title: "Cabinet Painting", description: "Kitchen and bathroom cabinets refinished in a new color." },
      { title: "Drywall Repair", description: "Patching holes and cracks before the paint goes on." },
      { title: "Deck & Fence Staining", description: "Stain and sealer for wood that's lost its color." },
      { title: "Color Help", description: "Help narrowing down colors and finishes for each room." },
    ],
    faqs: [
      { q: "Which finish should I use?", a: "Flatter finishes hide wall imperfections and shinier ones are easier to wipe clean. Ask us and we'll suggest one for each room." },
      { q: "Do I need to pick colors before you come out?", a: "No. We can talk through colors when we come out to look at the job." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
  decks: {
    id: "decks",
    label: "Decks & Patios",
    keywords: ["deck", "decks", "decking", "outdoor living", "patio cover", "patio covers", "pergola", "pergolas", "porch", "porches", "screened"],
    placeTypes: [],
    defaultServices: [
      { title: "New Decks", description: "Wood and composite decks designed around how you use the yard." },
      { title: "Deck Repair", description: "Replacing worn boards, loose railings and failing stairs." },
      { title: "Screened Porches", description: "Covered and screened spaces for bug-free evenings." },
      { title: "Pergolas & Covers", description: "Shade structures for decks and patios." },
      { title: "Railings & Stairs", description: "New railings and steps that match your deck." },
      { title: "Staining & Sealing", description: "Protecting wood decks from sun and rain." },
    ],
    faqs: [
      { q: "Wood or composite?", a: "Wood costs less up front and composite needs less upkeep. We'll walk you through both for your project." },
      { q: "Do I need a permit?", a: "Many deck projects do. Ask us and we'll explain what your project needs." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
  remodeling: {
    id: "remodeling",
    label: "Remodeling",
    keywords: ["remodel", "remodeling", "remodelers", "renovation", "renovations", "kitchen", "kitchens", "bath", "baths", "bathroom", "basement", "home improvement", "builders", "construction"],
    placeTypes: ["general_contractor"],
    defaultServices: [
      { title: "Kitchen Remodels", description: "Layouts, cabinets, counters and lighting for the room you use most." },
      { title: "Bathroom Remodels", description: "Showers, tubs, tile and vanities, from refreshes to full gut jobs." },
      { title: "Basement Finishing", description: "Turning unfinished space into rooms you'll use." },
      { title: "Additions", description: "More room without moving out of the neighborhood." },
      { title: "Interior Updates", description: "Flooring, trim, doors and built-ins." },
      { title: "Design Help", description: "Help planning the space and choosing materials." },
    ],
    faqs: [
      { q: "How long does a remodel take?", a: "It depends on the size of the project. We'll give you a schedule once we've seen the space and agreed on a plan." },
      { q: "Can I stay in the house during the work?", a: "Usually, yes. We'll talk through how to keep the rest of the house livable." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
  "tree-service": {
    id: "tree-service",
    label: "Tree Service",
    keywords: ["tree", "trees", "arborist", "arborists", "stump", "stumps", "tree care"],
    placeTypes: [],
    defaultServices: [
      { title: "Tree Removal", description: "Taking down dead, damaged or unwanted trees safely." },
      { title: "Trimming & Pruning", description: "Shaping trees and clearing branches from roofs and lines." },
      { title: "Stump Grinding", description: "Grinding stumps below the surface so you can use the space." },
      { title: "Storm Cleanup", description: "Clearing fallen trees and limbs after a storm." },
      { title: "Tree Health", description: "A look at trees that seem sick, leaning or unstable." },
      { title: "Lot Clearing", description: "Clearing brush and trees for new projects." },
    ],
    faqs: [
      { q: "Is this tree dangerous?", a: "Dead branches, cracks in the trunk and a new lean are all reasons to have it looked at. Call us and we'll come take a look." },
      { q: "Do you haul away the wood?", a: "Let us know what you'd like done with the wood and we'll include it in the estimate." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
  landscaping: {
    id: "landscaping",
    label: "Landscaping",
    keywords: ["landscaping", "landscape", "landscapes", "landscaper", "lawn", "lawns", "lawn care", "mowing", "yard", "yards", "garden", "gardens", "hardscape", "hardscaping", "irrigation", "sod"],
    placeTypes: ["landscaper", "gardener"],
    defaultServices: [
      { title: "Lawn Care", description: "Mowing, edging and trimming on a regular schedule." },
      { title: "Landscape Design", description: "Planting plans that suit your yard, sun and budget." },
      { title: "Planting & Mulch", description: "Shrubs, flowers and fresh mulch for the beds." },
      { title: "Hardscapes", description: "Patios, walkways and retaining walls." },
      { title: "Irrigation", description: "Sprinkler installation, repair and seasonal checks." },
      { title: "Seasonal Cleanups", description: "Spring and fall cleanups to reset the yard." },
    ],
    faqs: [
      { q: "Do you offer regular lawn service?", a: "Ask us about a schedule that fits your yard and the season." },
      { q: "When is the best time to plant?", a: "It depends on what you're planting. We'll suggest the right time when we talk through your yard." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
  "garage-doors": {
    id: "garage-doors",
    label: "Garage Doors",
    keywords: ["garage door", "garage doors", "overhead door", "overhead doors", "garage"],
    placeTypes: [],
    defaultServices: [
      { title: "Garage Door Repair", description: "Doors that stick, shake, sag or won't close all the way." },
      { title: "Spring Replacement", description: "Replacing broken torsion and extension springs." },
      { title: "New Garage Doors", description: "Help choosing a style and installing a new door." },
      { title: "Openers", description: "Opener repair, replacement and smart opener setup." },
      { title: "Off-Track Doors", description: "Getting crooked or jammed doors back on track." },
      { title: "Tune-Ups", description: "Adjusting, lubricating and checking the whole system." },
    ],
    faqs: [
      { q: "My door won't open. What should I do?", a: "If you heard a loud bang, a spring may have broken. Don't try to force the door; call us and we'll help." },
      { q: "Can I replace a spring myself?", a: "Garage door springs are under a lot of tension. We recommend leaving them to a technician." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
  flooring: {
    id: "flooring",
    label: "Flooring",
    keywords: ["flooring", "floors", "floor", "hardwood", "carpet", "carpets", "tile", "tiles", "vinyl", "laminate"],
    placeTypes: [],
    defaultServices: [
      { title: "Hardwood", description: "New hardwood floors installed, and old ones refinished." },
      { title: "Luxury Vinyl", description: "Water-resistant plank and tile for kitchens, baths and basements." },
      { title: "Tile", description: "Floor and wall tile, from bathrooms to backsplashes." },
      { title: "Carpet", description: "New carpet and pad for bedrooms and living areas." },
      { title: "Laminate", description: "The look of wood at a friendlier price." },
      { title: "Floor Repair", description: "Fixing damaged boards, lifted tiles and squeaks." },
    ],
    faqs: [
      { q: "Which flooring is best for my home?", a: "It depends on the room, pets, kids and budget. We'll help you compare options for each space." },
      { q: "Do you remove the old floor?", a: "Ask us when you get your estimate and we'll include removal if you need it." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
  handyman: {
    id: "handyman",
    label: "Handyman",
    keywords: ["handyman", "handymen", "handy man", "home repair", "home repairs", "odd jobs", "honey do", "honey-do", "property maintenance"],
    placeTypes: [],
    defaultServices: [
      { title: "Home Repairs", description: "Doors, drywall, trim and the small fixes that pile up." },
      { title: "Mounting & Hanging", description: "TVs, shelves, mirrors, art and curtain rods." },
      { title: "Assembly", description: "Furniture, playsets and anything that comes in a box." },
      { title: "Fixtures", description: "Light fixtures, faucets and ceiling fans swapped out." },
      { title: "Carpentry", description: "Small builds, trim work and fence or deck repairs." },
      { title: "Punch Lists", description: "Getting a house ready to sell, rent or move into." },
    ],
    faqs: [
      { q: "Is my job too small?", a: "Send us your list. Small jobs are what we do, and several can often be done in one visit." },
      { q: "How do you price jobs?", a: "Tell us what you need done and we'll explain how we'd price it before we start." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
  cleaning: {
    id: "cleaning",
    label: "House Cleaning",
    keywords: ["cleaning", "cleaners", "cleaner", "maid", "maids", "housekeeping", "janitorial", "sparkle"],
    placeTypes: [],
    defaultServices: [
      { title: "Regular Cleaning", description: "Weekly, every-other-week or monthly visits." },
      { title: "Deep Cleaning", description: "A top-to-bottom clean for when the house needs a reset." },
      { title: "Move-In & Move-Out", description: "Empty homes cleaned for the next chapter." },
      { title: "Kitchens & Baths", description: "Extra attention where grime builds up." },
      { title: "Post-Construction", description: "Dust and debris cleared after a project." },
      { title: "Office Cleaning", description: "Cleaning for small offices and workspaces." },
    ],
    faqs: [
      { q: "Do I need to provide supplies?", a: "Ask us when you book and we'll let you know what we bring." },
      { q: "Do I need to be home?", a: "Many customers aren't. We'll talk through access when you set up your first visit." },
      { q: "How do I book a visit?", a: "Call us or send a request through the form on this page and we'll get back to you." },
    ],
  },
  "junk-removal": {
    id: "junk-removal",
    label: "Junk Removal",
    keywords: ["junk", "hauling", "haul away", "haulers", "dumpster", "dumpsters", "debris", "cleanout", "cleanouts", "clean out"],
    placeTypes: [],
    defaultServices: [
      { title: "Furniture Removal", description: "Couches, mattresses, tables and anything too big to move yourself." },
      { title: "Appliance Removal", description: "Old fridges, washers, dryers and water heaters." },
      { title: "Garage & Attic Cleanouts", description: "Clearing out years of stuff in one visit." },
      { title: "Yard Debris", description: "Brush, branches and storm debris hauled away." },
      { title: "Construction Debris", description: "Drywall, lumber and leftovers from a project." },
      { title: "Estate Cleanouts", description: "Help clearing a home with care." },
    ],
    faqs: [
      { q: "What can you take?", a: "Most household items, furniture and debris. Tell us what you have and we'll let you know." },
      { q: "Do I need to carry it out?", a: "No. Show us what's going and we'll do the lifting." },
      { q: "How do I get a price?", a: "Call us or send a request with a description or photos and we'll get back to you." },
    ],
  },
  fencing: {
    id: "fencing",
    label: "Fencing",
    keywords: ["fence", "fences", "fencing", "gate", "gates", "railing", "railings"],
    placeTypes: [],
    defaultServices: [
      { title: "Wood Fences", description: "Privacy and picket fences built from wood." },
      { title: "Vinyl Fences", description: "Low-upkeep fences that don't need paint." },
      { title: "Aluminum & Ornamental", description: "Open fences for pools and front yards." },
      { title: "Chain Link", description: "Practical fencing for yards, pets and property lines." },
      { title: "Gates", description: "Walk gates and driveway gates, manual or automatic." },
      { title: "Fence Repair", description: "Leaning posts, broken pickets and sagging gates." },
    ],
    faqs: [
      { q: "Do I need a survey?", a: "Knowing your property line matters. Ask us and we'll explain what you need before we build." },
      { q: "Which fence is right for me?", a: "It depends on privacy, pets, upkeep and budget. We'll help you compare options." },
      { q: "How do I get an estimate?", a: "Call us or send a request through the form on this page and we'll set up a time to take a look." },
    ],
  },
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
