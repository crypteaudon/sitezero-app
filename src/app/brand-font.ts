import { Archivo } from "next/font/google";

/**
 * SiteZero's brand face, self-hosted, for SiteZero's own pages (marketing, claim).
 * Not preloaded: the build attaches preloads to every page that shares the stylesheet,
 * customer sites included. A size-matched fallback keeps headings from jumping while it loads.
 */
export const brand = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap", preload: false });
