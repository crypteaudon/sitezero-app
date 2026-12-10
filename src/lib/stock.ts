import type { Industry } from "./types";

// Illustrative stock photos (Unsplash License: free for commercial use, no attribution required).
// Used only when a business has no Google photos of its own, and always labeled on the page.
// Served from Unsplash's CDN; ids were checked to load.
export interface StockPhoto {
  id: string;
  alt: string;
}

const u = (id: string, alt: string): StockPhoto => ({ id, alt });

export const STOCK: Record<Industry, { hero: StockPhoto; more: StockPhoto[] }> = {
  hvac: {
    hero: u("1776860150305-108ed577d7d4", "Outdoor heat pump beside a brick home"),
    more: [
      u("1761330440311-16e160cad236", "Bright living room with a wall-mounted mini-split"),
      u("1718203862467-c33159fdc504", "Air conditioning condenser on a brick wall"),
      u("1598228723793-52759bba239c", "Brick family home with a green lawn"),
    ],
  },
  plumbing: {
    hero: u("1676210134188-4c05dd172f89", "Plumber repairing pipes under a sink"),
    more: [
      u("1542013936693-884638332954", "Kitchen faucet running water"),
      u("1749532125405-70950966b0e5", "Plumber working in a modern bathroom"),
      u("1676210134190-3f2c0d5cf58d", "Plumber tightening a fitting"),
    ],
  },
  roofing: {
    hero: u("1635424709961-f3a150459ad4", "Roofers installing shingles on a house"),
    more: [
      u("1643225523483-e2c434191bba", "Roofer carrying a bundle of shingles"),
      u("1673645652590-9d21295bf4ac", "Close-up of dark roof tiles"),
      u("1570129477492-45c003edd2be", "Gray home with a new roof"),
    ],
  },
  electrical: {
    hero: u("1621905251189-08b45d6a269e", "Electrician working on wiring"),
    more: [
      u("1758101755915-462eddc23f57", "Electrician testing a panel with a multimeter"),
      u("1473308822086-710304d7d30c", "Warm light bulbs hanging in a room"),
      u("1553873002-785d775854c9", "Clamp meter and electrician's tools"),
    ],
  },
  "pest-control": {
    hero: u("1625603736199-775425d2890a", "Blue house with a neat front lawn"),
    more: [
      u("1760527072562-6ab5bd3054dc", "Technician using a pressure sprayer"),
      u("1747659629851-a92bd71149f6", "Close-up of a pest control sprayer"),
      u("1763810885136-16d4e379e891", "Close-up of an ant"),
    ],
  },
};

export function stockUrl(id: string, width = 1600): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;
}
