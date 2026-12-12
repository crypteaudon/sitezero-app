import type { Site } from "./types";

// What each plan turns on for a customer's site. Previews show the full Site + Leads
// experience so owners can see what they'd get.

/** A page per service, linked from the home page and listed in the sitemap. */
export const hasServicePages = (site: Site) => site.status === "preview" || site.plan === "leads" || site.plan === "ai";

/** Search engines and AI search may index the site. Previews and samples stay out. */
export const isIndexable = (site: Site) => site.status === "active";
