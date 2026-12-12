// Tiers and prices, matched to Todd's Websites (see "SiteZero Product Strategy v2").
import type { PlanId } from "./types";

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
    setup: 297,
    summary: "Your website, hosted, with SEO and AI search built in.",
    includes: [
      "Your website, hosted and secure",
      "Your own domain, registered in your name",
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
    setup: 497,
    popular: true,
    summary: "Adds missed-call text back, booking, review requests and a page for each service.",
    includes: [
      "Everything in Site",
      "Text back missed calls automatically",
      "Online booking with calendar sync",
      "Review requests after each job",
      "Estimates, invoices and payments",
      "A page for each service you offer, written for your business",
    ],
  },
  {
    id: "ai",
    name: "Site + AI",
    monthly: 247,
    setup: 597,
    summary: "Adds an AI receptionist, 24/7 chat, weekly posts and a monthly AI visibility report.",
    includes: [
      "Everything in Site + Leads",
      "AI receptionist that answers and books calls",
      "24/7 chat on your website",
      "A new blog post every week",
      "Monthly AI visibility report: how ChatGPT, Gemini and Perplexity answer for your trade and town",
    ],
  },
];

export const isPlanId = (v: unknown): v is PlanId => v === "site" || v === "leads" || v === "ai";
