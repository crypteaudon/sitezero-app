// Copy and content for the SiteZero marketing pages. Keep every claim true:
// no invented customer counts, stats, logos or testimonials.

export interface Testimonial {
  quote: string;
  name: string;
  business: string;
  city: string;
}

/**
 * Real customer quotes only, each with the customer's permission to be quoted.
 * The testimonials section stays hidden while this list is empty.
 */
export const TESTIMONIALS: Testimonial[] = [];

export const TRADES_LIVE = [
  "HVAC",
  "Plumbing",
  "Roofing",
  "Electrical",
  "Pest control",
  "Painting",
  "Decks & patios",
  "Remodeling",
  "Landscaping",
  "Garage doors",
  "Flooring",
  "Handyman",
  "House cleaning",
  "Carpet cleaning",
  "Junk removal",
  "Tree service",
  "Pressure washing",
  "Fencing",
];

export const TRADES_NEXT = ["Pool service", "Auto detailing", "Accounting & CPAs"];

export const HOW_IT_WORKS = [
  {
    title: "Type your business name",
    body: "We find your Google listing and pull in your phone, hours, rating and reviews.",
  },
  {
    title: "Add your email",
    body: "So we can send you the link. No card, no sales call.",
  },
  {
    title: "See your site, then claim it",
    body: "A finished site with a design made for your trade. Pick a plan when you're ready to go live.",
  },
];

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ_GENERAL: FaqItem[] = [
  {
    q: "What is SiteZero?",
    a: "SiteZero builds websites for local service businesses from their Google listing. You see your finished site first, and only pay if you want to keep it.",
  },
  {
    q: "Is the preview really free?",
    a: "Yes. Building and viewing your preview is free and doesn't need a card or a sales call. You only pay when you claim the site and choose a plan.",
  },
  {
    q: "Where does the information on my site come from?",
    a: "From your public Google Business Profile: your name, phone number, address, hours, rating, reviews and photos. If something's out of date there, it will be on the preview too. You can change it before or after you go live.",
  },
  {
    q: "What if I can't find my business, or it isn't on Google yet?",
    a: "Choose \"Enter your business details instead\" when you build your site. Type in your business name, trade, city and phone number, and we'll build your preview from that.",
  },
  {
    q: "Which trades do you build sites for?",
    a: "18 home-service trades today, from HVAC, plumbing and roofing to painting, landscaping, cleaning and fencing. Each trade has several designs, so your site won't look like the business down the street. You can see a sample for every trade on our home page.",
  },
  {
    q: "Will my business show up on Google and in AI answers like ChatGPT?",
    a: "Every plan is built so search engines and AI search can find and understand your business: clear page titles, a sitemap, and your services, hours, service area and reviews marked up in a format they read. Search engines list your site once it's on your own domain; until then, its SiteZero address stays out of search. Site + Leads adds a page for each service. No one can promise a ranking, and AI tools lean heavily on your Google reviews and profile, so the review requests in Site + Leads help too. Site + AI includes a monthly report showing how ChatGPT, Gemini and Perplexity answer for your trade and town.",
  },
  {
    q: "Can I change things on my site?",
    a: "Yes. After you claim it, sign in to your dashboard to update your wording, services, service areas, photos, logo and colors, or switch to another design for your trade. If you'd rather we set it up, choose \"Have us customize it for you\" when you claim your site.",
  },
  {
    q: "What happens to my preview if I don't claim it?",
    a: "It stays online for 14 days and is hidden from Google and other search engines. After that, the link shows that the preview has ended, but we keep your site saved, so you can still claim it and go live. Want it gone sooner? Use the Remove preview link at the top of the preview and it comes down right away. If we've been emailing you about it, those emails stop too.",
  },
];

export const FAQ_BILLING: FaqItem[] = [
  {
    q: "Is there a contract?",
    a: "No. Monthly plans have no contract and you can cancel anytime. If you choose yearly billing when you claim your site, you get 12 months for the price of 10.",
  },
  {
    q: "Is there a setup fee?",
    a: "Not to go live. If you'd like us to customize your site before launch (adding your photos, services and service areas), there's an optional one-time fee that depends on your plan, shown before you pay. If we built your site and reached out to you, that fee is waived.",
  },
  {
    q: "Do I own my domain?",
    a: "Yes. It's registered to your business as the legal owner, with SiteZero as the technical contact so we can handle renewals. Your details are kept private, and you can take it with you anytime. You can buy one from your dashboard, and we charge only what the registrar charges, once a year. Connecting a domain you already have is free.",
  },
  {
    q: "What happens if I cancel?",
    a: "Your site stays live until the end of the period you've paid for, then goes offline. We keep it saved, so you can choose a plan later to bring it back. Your domain stays yours.",
  },
  {
    q: "Can I switch plans later?",
    a: "Yes. You can move up or down between plans at any time from Plan & billing in your dashboard, or send us a message and we'll do it for you.",
  },
];

export const AUDIT_CHECKS = [
  { title: "Speed", body: "How fast your site loads on a phone, where most of your customers are." },
  { title: "Mobile", body: "Whether buttons, text and your phone number work well on a small screen." },
  { title: "Search basics", body: "Titles, descriptions and business details that help Google understand your site." },
  { title: "Reviews", body: "Whether your Google rating and reviews show up where customers can see them." },
  { title: "Lead capture", body: "How easy it is to call you or send a request from any page." },
  { title: "Booking", body: "Whether customers can request a time without waiting on a callback." },
];

/** AI search part of the audit: can ChatGPT, Google AI and Perplexity find, read and recommend the business. */
export const AI_AUDIT_CHECKS = [
  {
    title: "Mentioned by AI",
    body: "We ask ChatGPT, Gemini and Perplexity who to call for your trade in your town, and show you whether your business comes up.",
  },
  {
    title: "Readable by AI",
    body: "Whether AI search tools are allowed to visit your site, and whether your name, services, hours and service area are marked up so they can read them.",
  },
  {
    title: "Answers AI can quote",
    body: "Whether your site plainly says what you do, where you work and answers common questions, so AI tools have something to cite.",
  },
];

/** Contact form topics (key -> label stored with the message). */
export const TOPICS = {
  question: "A question about SiteZero",
  preview: "Help with my preview or claim",
  remove: "Remove a preview of my business",
  billing: "Billing",
  other: "Something else",
} as const;
