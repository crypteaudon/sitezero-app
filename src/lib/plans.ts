// Tiers and prices, matched to Todd's Websites (see "SiteZero Product Strategy v2").
export type PlanId = "site" | "leads" | "ai";

export interface Plan {
  id: PlanId;
  name: string;
  monthly: number;
  /** One-time fee for a done-for-you build-out. Waived for outbound claims. */
  setup: number;
  popular?: boolean;
  includes: string[];
}

export const PLANS: Plan[] = [
  {
    id: "site",
    name: "Site",
    monthly: 47,
    setup: 297,
    includes: [
      "Your website, hosted and secure",
      "Your own domain, registered in your name",
      "Google reviews shown on your site",
      "Contact form and lead inbox",
    ],
  },
  {
    id: "leads",
    name: "Site + Leads",
    monthly: 97,
    setup: 497,
    popular: true,
    includes: [
      "Everything in Site",
      "Text back missed calls automatically",
      "Online booking with calendar sync",
      "Review requests after each job",
      "Estimates, invoices and payments",
    ],
  },
  {
    id: "ai",
    name: "Site + AI",
    monthly: 247,
    setup: 597,
    includes: [
      "Everything in Site + Leads",
      "AI receptionist that answers and books calls",
      "24/7 chat on your website",
      "A new blog post every week",
    ],
  },
];

export const isPlanId = (v: unknown): v is PlanId => v === "site" || v === "leads" || v === "ai";
