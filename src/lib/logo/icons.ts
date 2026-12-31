/**
 * Simple line icons for logos, drawn on a 24×24 grid with round strokes. Each trade has a few
 * that fit; owners can pick any. Strokes scale with the icon, so they stay bold at small sizes.
 */
export const ICONS = {
  house: "M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5.5h4V20",
  roof: "M2 12.5 12 4.5l10 8M5.5 16.5 12 11.3l6.5 5.2M8.5 20.5h7",
  wrench: "M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7a4 4 0 0 0-2-2ZM5 19l2-2",
  drop: "M12 3.5s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11ZM9.5 15a2.5 2.5 0 0 0 2.5 2.5",
  bolt: "M13.5 2.5 5 13.5h6l-1.5 8 8.5-11h-6Z",
  snowflake: "M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2",
  flame: "M12 21.5a6.5 6.5 0 0 0 6.5-6.5c0-4-3-6-4-9.5-1.5 2-2 3.5-2 5-1-1-2-2-2.2-4C8 9 5.5 11.5 5.5 15a6.5 6.5 0 0 0 6.5 6.5Z",
  leaf: "M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l8-8",
  tree: "M12 22v-6M12 2.5 6 10h3l-4 5.5h14L15 10h3Z",
  roller: "M4 4h13v5H4zM17 6.5h2.5V12H11v3M10 15h2v6.5h-2z",
  brush: "M14 4l6 6-7.5 7.5-6-6ZM6.5 11.5 3 21l9.5-3.5",
  fence: "M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14M3 10.5h18M3 16h18",
  garage: "M3 10 12 4l9 6v11H3ZM6.5 21v-8.5h11V21M6.5 15h11M6.5 17.5h11",
  deck: "M3 9h18M3 13h18M3 17h18M6 9v12M18 9v12M12 4v5",
  truck: "M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5v3h-7M6 18.5a1.8 1.8 0 1 0 0-.1M17 18.5a1.8 1.8 0 1 0 0-.1",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM18.5 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z",
  shield: "M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6Z M8.5 12l2.5 2.5 4.5-5",
  bug: "M8.5 8.5a3.5 3.5 0 0 1 7 0M7 10.5h10v4a5 5 0 0 1-10 0ZM12 10.5V19M3.5 9.5 7 11M20.5 9.5 17 11M3.5 18 7 16M20.5 18 17 16",
  spray: "M5 10h7v11H5zM6.5 10V6.5h4V10M10.5 6.5 13 5M16 4.5h.01M19 6h.01M16.5 8h.01M19.5 9.5h.01",
  hammer: "M14 3.5 20.5 10 18 12.5 11.5 6ZM13 9 4 18l2 2 9-9",
  tiles: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
  hardhat: "M3 17h18M4.5 17a7.5 7.5 0 0 1 15 0M10 9.8V6h4v3.8",
  check: "M4.5 12.5 9.5 17.5 19.5 6.5",
} as const;

export type IconId = keyof typeof ICONS;

/** Icons that fit each trade, best first. */
export const TRADE_ICONS: Record<string, IconId[]> = {
  roofing: ["roof", "house", "hardhat", "shield"],
  hvac: ["snowflake", "flame", "house", "check"],
  plumbing: ["drop", "wrench", "house", "check"],
  electrical: ["bolt", "house", "check", "shield"],
  "pest-control": ["shield", "bug", "house", "leaf"],
  painting: ["roller", "brush", "house", "drop"],
  decks: ["deck", "house", "hammer", "tree"],
  remodeling: ["hammer", "house", "hardhat", "tiles"],
  landscaping: ["leaf", "tree", "house", "sparkle"],
  "garage-doors": ["garage", "house", "wrench", "shield"],
  flooring: ["tiles", "hammer", "house", "check"],
  handyman: ["hammer", "wrench", "house", "check"],
  cleaning: ["sparkle", "house", "check", "drop"],
  "carpet-cleaning": ["sparkle", "drop", "house", "check"],
  "junk-removal": ["truck", "house", "check", "sparkle"],
  "tree-service": ["tree", "leaf", "hardhat", "shield"],
  "pressure-washing": ["spray", "drop", "sparkle", "house"],
  fencing: ["fence", "house", "hammer", "shield"],
};
