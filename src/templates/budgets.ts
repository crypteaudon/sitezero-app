import type { Industry } from "@/lib/types";

/**
 * Budget ranges asked on request forms for higher-ticket trades, so owners can spot a mismatch
 * before driving out for an estimate. These are only answer choices for the customer, never
 * prices the business charges.
 */
export const BUDGETS: Partial<Record<Industry, string[]>> = {
  roofing: ["Under $1,000", "$1,000–$10,000", "$10,000–$25,000", "$25,000+"],
  remodeling: ["Under $10,000", "$10,000–$30,000", "$30,000–$75,000", "$75,000+"],
  decks: ["Under $5,000", "$5,000–$15,000", "$15,000–$30,000", "$30,000+"],
  fencing: ["Under $3,000", "$3,000–$7,500", "$7,500–$15,000", "$15,000+"],
  flooring: ["Under $3,000", "$3,000–$10,000", "$10,000–$20,000", "$20,000+"],
  painting: ["Under $2,000", "$2,000–$5,000", "$5,000–$10,000", "$10,000+"],
  landscaping: ["Under $2,500", "$2,500–$10,000", "$10,000–$25,000", "$25,000+"],
};

export const BUDGET_UNSURE = "Not sure yet";
