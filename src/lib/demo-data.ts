import { TRADE_STYLES } from "@/templates/styles/trades";
import type { Industry, Review, ServicePageContent, Site } from "./types";
import demoServicePages from "./demo-service-pages.json";

/** Full service pages for each trade's sample, written once with the same writer real sites use. */
const DEMO_SERVICE_PAGES = demoServicePages as Partial<Record<Industry, Record<string, ServicePageContent>>>;

// Fictional sample businesses, used for local development and as showcase sites.
// They are always labeled as samples on the page (see PreviewBar and Reviews).
const created = "2026-12-01T00:00:00.000Z";

const LAUNCH_DEMOS: Site[] = [
  {
    id: "demo-hvac",
    slug: "demo-hvac",
    status: "preview",
    industry: "hvac",
    source: "demo",
    createdAt: created,
    content: { serviceAreas: ["Marietta", "Kennesaw", "Smyrna", "Acworth", "Roswell"] },
    business: {
      name: "Northside Comfort Air",
      phone: "(770) 555-0142",
      formattedAddress: "1200 Example Pkwy, Marietta, GA 30060",
      city: "Marietta",
      region: "GA",
      rating: 4.9,
      reviewCount: 212,
      category: "HVAC contractor",
      hours: [
        "Monday: 7:00 AM – 6:00 PM",
        "Tuesday: 7:00 AM – 6:00 PM",
        "Wednesday: 7:00 AM – 6:00 PM",
        "Thursday: 7:00 AM – 6:00 PM",
        "Friday: 7:00 AM – 6:00 PM",
        "Saturday: 8:00 AM – 2:00 PM",
        "Sunday: Closed",
      ],
      reviews: [
        { author: "Sample reviewer", rating: 5, text: "Came out the same afternoon our AC quit. Explained the problem clearly and had it running again before dinner.", when: "Sample" },
        { author: "Sample reviewer", rating: 5, text: "Friendly tech, showed up on time, and cleaned up after the tune-up.", when: "Sample" },
        { author: "Sample reviewer", rating: 4, text: "Good communication from booking to finish.", when: "Sample" },
      ],
    },
  },
  {
    id: "demo-plumbing",
    slug: "demo-plumbing",
    status: "preview",
    industry: "plumbing",
    source: "demo",
    createdAt: created,
    content: { serviceAreas: ["Decatur", "Tucker", "Avondale Estates", "Stone Mountain"] },
    business: {
      name: "Clearline Plumbing Co.",
      phone: "(404) 555-0187",
      formattedAddress: "48 Sample St, Decatur, GA 30030",
      city: "Decatur",
      region: "GA",
      rating: 4.8,
      reviewCount: 96,
      category: "Plumber",
      hours: [
        "Monday: Open 24 hours",
        "Tuesday: Open 24 hours",
        "Wednesday: Open 24 hours",
        "Thursday: Open 24 hours",
        "Friday: Open 24 hours",
        "Saturday: Open 24 hours",
        "Sunday: Open 24 hours",
      ],
      reviews: [
        { author: "Sample reviewer", rating: 5, text: "Fixed a leak under the kitchen sink quickly and gave us a heads-up about the water heater.", when: "Sample" },
        { author: "Sample reviewer", rating: 5, text: "Answered at 11pm and talked me through shutting off the water.", when: "Sample" },
      ],
    },
  },
  {
    id: "demo-roofing",
    slug: "demo-roofing",
    status: "preview",
    industry: "roofing",
    source: "demo",
    createdAt: created,
    content: { serviceAreas: ["Phoenix", "Scottsdale", "Tempe", "Glendale"] },
    business: {
      name: "Summit Ridge Roofing",
      phone: "(602) 555-0119",
      formattedAddress: "300 Demo Rd, Phoenix, AZ 85016",
      city: "Phoenix",
      region: "AZ",
      rating: 4.9,
      reviewCount: 158,
      category: "Roofing contractor",
      hours: [
        "Monday: 8:00 AM – 5:00 PM",
        "Tuesday: 8:00 AM – 5:00 PM",
        "Wednesday: 8:00 AM – 5:00 PM",
        "Thursday: 8:00 AM – 5:00 PM",
        "Friday: 8:00 AM – 5:00 PM",
        "Saturday: Closed",
        "Sunday: Closed",
      ],
      reviews: [
        { author: "Sample reviewer", rating: 5, text: "Walked the whole roof with me after the hailstorm and sent photos of everything.", when: "Sample" },
        { author: "Sample reviewer", rating: 5, text: "New roof done in two days and the yard was spotless afterward.", when: "Sample" },
      ],
    },
  },
  {
    id: "demo-electrical",
    slug: "demo-electrical",
    status: "preview",
    industry: "electrical",
    source: "demo",
    createdAt: created,
    content: { serviceAreas: ["Atlanta", "Sandy Springs", "Brookhaven", "Dunwoody"] },
    business: {
      name: "Brightwire Electric",
      phone: "(470) 555-0163",
      formattedAddress: "77 Example Ave, Atlanta, GA 30305",
      city: "Atlanta",
      region: "GA",
      rating: 5,
      reviewCount: 74,
      category: "Electrician",
      hours: [
        "Monday: 7:30 AM – 5:30 PM",
        "Tuesday: 7:30 AM – 5:30 PM",
        "Wednesday: 7:30 AM – 5:30 PM",
        "Thursday: 7:30 AM – 5:30 PM",
        "Friday: 7:30 AM – 5:30 PM",
        "Saturday: Closed",
        "Sunday: Closed",
      ],
      reviews: [
        { author: "Sample reviewer", rating: 5, text: "Installed our EV charger and explained the panel upgrade options without any pressure.", when: "Sample" },
        { author: "Sample reviewer", rating: 5, text: "Tracked down a dead circuit nobody else could find.", when: "Sample" },
      ],
    },
  },
  {
    id: "demo-pest-control",
    slug: "demo-pest-control",
    status: "preview",
    industry: "pest-control",
    source: "demo",
    createdAt: created,
    content: { serviceAreas: ["Lawrenceville", "Snellville", "Buford", "Duluth"] },
    business: {
      name: "Greenfield Pest Solutions",
      phone: "(678) 555-0175",
      formattedAddress: "12 Sample Ln, Lawrenceville, GA 30046",
      city: "Lawrenceville",
      region: "GA",
      rating: 4.7,
      reviewCount: 131,
      category: "Pest control service",
      hours: [
        "Monday: 8:00 AM – 6:00 PM",
        "Tuesday: 8:00 AM – 6:00 PM",
        "Wednesday: 8:00 AM – 6:00 PM",
        "Thursday: 8:00 AM – 6:00 PM",
        "Friday: 8:00 AM – 6:00 PM",
        "Saturday: 9:00 AM – 1:00 PM",
        "Sunday: Closed",
      ],
      reviews: [
        { author: "Sample reviewer", rating: 5, text: "The ant problem in our kitchen was gone within a week.", when: "Sample" },
        { author: "Sample reviewer", rating: 4, text: "Tech explained what he was treating and what to watch for.", when: "Sample" },
      ],
    },
  },
];

const WEEKDAYS = (open: string, sat: string | null): string[] => [
  ...["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((d) => `${d}: ${open}`),
  `Saturday: ${sat ?? "Closed"}`,
  "Sunday: Closed",
];
const sample = (rating: number, text: string): Review => ({ author: "Sample reviewer", rating, text, when: "Sample" });

function demo(
  industry: Industry,
  name: string,
  city: string,
  zip: string,
  phone: string,
  rating: number,
  reviewCount: number,
  category: string,
  areas: string[],
  reviews: Review[],
  sat: string | null = "8:00 AM – 1:00 PM",
  region = "GA",
): Site {
  return {
    id: `demo-${industry}`,
    slug: `demo-${industry}`,
    status: "preview",
    industry,
    source: "demo",
    createdAt: created,
    content: { serviceAreas: [city, ...areas] },
    business: {
      name,
      phone,
      formattedAddress: `100 Sample Rd, ${city}, ${region} ${zip}`,
      city,
      region,
      rating,
      reviewCount,
      category,
      hours: WEEKDAYS("8:00 AM – 5:00 PM", sat),
      reviews,
    },
  };
}

const NEW_TRADE_DEMOS: Site[] = [
  demo("painting", "Brushline Painting Co.", "Alpharetta", "30009", "(770) 555-0119", 4.9, 88, "Painter", ["Milton", "Roswell", "Johns Creek"], [
    sample(5, "They taped, covered and moved everything before starting, and the lines along the ceiling are perfect."),
    sample(5, "Helped us pick a finish for every room. The house looks brand new."),
    sample(4, "On schedule and tidy every day."),
  ]),
  demo("decks", "Cedar & Rail Decks", "Canton", "30114", "(770) 555-0163", 4.8, 54, "Deck builder", ["Woodstock", "Holly Springs", "Ball Ground"], [
    sample(5, "Our new deck is the best room in the house now. Solid, square and exactly what we drew on a napkin."),
    sample(5, "They walked us through wood versus composite without any pressure."),
  ]),
  demo("remodeling", "Hearthstone Remodeling", "Boston", "02116", "(617) 555-0108", 4.9, 47, "Remodeler", ["Cambridge", "Brookline", "Newton"], [
    sample(5, "Our kitchen remodel stayed on the schedule they gave us, and we always knew what was next."),
    sample(5, "Clean job site, great communication, beautiful tile work."),
    sample(4, "Small hiccup with a delivery, but they handled it quickly."),
  ], "8:00 AM – 1:00 PM", "MA"),
  demo("landscaping", "Fernway Landscapes", "Franklin", "37064", "(615) 555-0131", 4.8, 112, "Landscaper", ["Brentwood", "Nolensville", "Spring Hill"], [
    sample(5, "The yard has never looked this good. New beds, fresh mulch and a weekly mow."),
    sample(5, "Reliable crew that shows up when they say they will."),
  ], "8:00 AM – 1:00 PM", "TN"),
  demo("garage-doors", "Liftline Garage Doors", "Kennesaw", "30144", "(770) 555-0156", 4.9, 203, "Garage door supplier", ["Marietta", "Acworth", "Powder Springs"], [
    sample(5, "Spring snapped on a Saturday morning and they had us back in business by lunch."),
    sample(5, "Explained the options for a new door and installed it in a day."),
    sample(4, "Fair, clear pricing before they started."),
  ], "8:00 AM – 4:00 PM"),
  demo("flooring", "Plank & Grain Flooring", "Seattle", "98103", "(206) 555-0184", 4.7, 69, "Flooring contractor", ["Bellevue", "Shoreline", "Redmond"], [
    sample(5, "Our new hardwood floors are gorgeous and the transitions between rooms are seamless."),
    sample(4, "Helped us choose a vinyl that stands up to two dogs."),
  ], "8:00 AM – 1:00 PM", "WA"),
  demo("handyman", "Fix-It Fred's Home Repair", "Smyrna", "30080", "(770) 555-0127", 4.9, 141, "Handyman", ["Vinings", "Mableton", "Marietta"], [
    sample(5, "Knocked out eight things on our list in one afternoon."),
    sample(5, "Mounted the TV, fixed a sticky door and patched drywall. Will call again."),
    sample(5, "Friendly, careful and cleaned up after himself."),
  ]),
  demo("cleaning", "Brightnest Home Cleaning", "Dunwoody", "30338", "(678) 555-0149", 4.9, 176, "House cleaning service", ["Sandy Springs", "Brookhaven", "Chamblee"], [
    sample(5, "Walking in after they clean is the best part of my week."),
    sample(5, "They remember how we like things done every visit."),
    sample(4, "Easy to reschedule when we travel."),
  ], null),
  demo("carpet-cleaning", "Fresh Fiber Carpet Care", "Lawrenceville", "30043", "(678) 555-0193", 4.8, 98, "Carpet cleaning service", ["Snellville", "Dacula", "Grayson"], [
    sample(5, "Got out stains in the living room I'd given up on."),
    sample(5, "Our rug looks the way it did the day we bought it."),
  ]),
  demo("junk-removal", "Haul Monkeys Junk Removal", "Houston", "77007", "(713) 555-0171", 4.9, 158, "Junk removal service", ["Katy", "Sugar Land", "Pearland"], [
    sample(5, "Cleared out our whole garage in two hours. We could park in it the same night."),
    sample(5, "Took an old sofa and fridge down two flights of stairs without a scratch on the walls."),
  ], "8:00 AM – 1:00 PM", "TX"),
  demo("tree-service", "Tall Oak Tree Care", "Roswell", "30075", "(770) 555-0122", 4.8, 77, "Tree service", ["Alpharetta", "Milton", "Sandy Springs"], [
    sample(5, "Took down a leaning pine right next to the house without touching the roof."),
    sample(5, "Stump grinding was quick and they raked everything up."),
  ]),
  demo("pressure-washing", "Bluewave Pressure Washing", "Woodstock", "30188", "(678) 555-0166", 5.0, 64, "Pressure washing service", ["Canton", "Kennesaw", "Holly Springs"], [
    sample(5, "The driveway looks poured yesterday."),
    sample(5, "Soft washed the siding and it's white again. Neighbors asked who we used."),
  ]),
  demo("fencing", "Straightline Fence Co.", "McDonough", "30253", "(770) 555-0145", 4.7, 83, "Fence contractor", ["Stockbridge", "Locust Grove", "Hampton"], [
    sample(5, "Our privacy fence is straight, solid and the gate closes perfectly."),
    sample(4, "Helped us sort out the property line before building."),
  ]),
];

/** One sample business per trade. */
export const BASE_DEMOS: Site[] = [...LAUNCH_DEMOS, ...NEW_TRADE_DEMOS];

/** Slug for a trade's sample in a given style (0-based). */
export const demoSlug = (industry: Industry, style: number) => (style === 0 ? `demo-${industry}` : `demo-${industry}-${style + 1}`);

/** Every trade's sample in each of its styles. The launch trades' first five stay first. */
export const DEMO_SITES: Site[] = [0, 1, 2, 3, 4, 5].flatMap((style) =>
  BASE_DEMOS.filter((s) => style < TRADE_STYLES[s.industry].styles.length).map((s) => {
    const slug = demoSlug(s.industry, style);
    return { ...s, id: slug, slug, content: { ...s.content, style, servicePages: DEMO_SERVICE_PAGES[s.industry] } };
  }),
);

/** Fictional search results used when no Google Places key is configured. */
export const DEMO_PLACES = BASE_DEMOS.map((s) => ({
  placeId: `demo:${s.slug}`,
  name: s.business.name,
  address: s.business.formattedAddress ?? "",
  rating: s.business.rating,
  reviewCount: s.business.reviewCount,
  industry: s.industry,
}));
