// Tiers and prices, matched to Todd's Websites (see "SiteZero Product Strategy v2").
import type { Industry, PlanId } from "./types";

export type { PlanId };

export interface Plan {
  id: PlanId;
  name: string;
  monthly: number;
  /** One-time fee for a done-for-you build-out. Waived for outbound claims. */
  setup: number;
  popular?: boolean;
  /** One line for the home page */
  summary: string;
  includes: string[];
}

export const PLANS: Plan[] = [
  {
    id: "site",
    name: "Site",
    monthly: 47,
    setup: 199,
    summary: "Your website, hosted, with SEO and AI search built in.",
    includes: [
      "Your website, hosted and secure",
      "Your own domain in your name (billed at cost)",
      "Google reviews shown on your site",
      "Contact form and lead inbox",
      "SEO built in: page titles, sitemap and business details search engines can read",
      "Open to AI search, so ChatGPT, Google AI and Perplexity can find and cite you",
    ],
  },
  {
    id: "leads",
    name: "Site + Leads",
    monthly: 97,
    setup: 299,
    popular: true,
    summary: "Adds missed-call text back, booking, review requests, service pages and weekly posts.",
    includes: [
      "Everything in Site",
      "Text back missed calls automatically",
      "Online booking with calendar sync",
      "Review requests after each job",
      "Estimates, invoices and payments",
      "A page for each service you offer, written for your business",
      "A new blog post every week",
    ],
  },
  {
    id: "ai",
    name: "Site + AI",
    monthly: 247,
    setup: 499,
    summary: "Adds an AI receptionist, 24/7 chat and a monthly AI visibility report.",
    includes: [
      "Everything in Site + Leads",
      "AI receptionist that answers and books calls",
      "24/7 chat on your website",
      "Monthly AI visibility report: how ChatGPT, Gemini and Perplexity answer for your trade and town",
    ],
  },
];

export const isPlanId = (v: unknown): v is PlanId => v === "site" || v === "leads" || v === "ai";

/** Add-on any plan can buy: AI answers only when the owner can't, sorts emergencies from quotes and texts the owner. */
export const SCREENER = {
  id: "screener",
  name: "After-hours call screener",
  monthly: 99,
  summary: "An AI assistant answers when you can't: nights, weekends, or while you're on a job.",
  includes: [
    "Tells callers it's your AI assistant and takes their name, number and what they need",
    "Sorts emergencies from quote requests and texts you about emergencies right away",
    "Every call summarized in your inbox",
  ],
  /** Site + AI already includes a full AI receptionist */
  includedIn: ["ai"] as PlanId[],
};

/** Seasonal trades can pause in the off-season: the website, domain and reviews stay up; lead tools switch off. */
export const WINTER_PAUSE = { monthly: 19, maxMonths: 4 };
const PAUSABLE: Industry[] = ["landscaping"];
export const pausable = (industry: Industry) => PAUSABLE.includes(industry);

/** Plans whose features need texting approval (missed-call text back, review requests). */
export const TEXTING_PLANS: PlanId[] = ["leads", "ai"];
