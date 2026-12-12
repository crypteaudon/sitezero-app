import type { Industry } from "@/lib/types";

// Trade silhouettes for the Craft design's hero photo. Paths use 0..1 coordinates
// (clipPathUnits="objectBoundingBox") so they scale to any box; `aspect` is width / height.

export interface TradeShape {
  path: string;
  aspect: number;
}

const r = (n: number) => Math.round(n * 1000) / 1000;

function pickets(count: number, w: number): string {
  const gap = (1 - count * w) / (count - 1);
  return Array.from({ length: count }, (_, i) => {
    const x = i * (w + gap);
    return `M${r(x)},0.13 L${r(x + w / 2)},0 L${r(x + w)},0.13 L${r(x + w)},1 L${r(x)},1 Z`;
  }).join(" ");
}

function planks(rows: number): string {
  const gap = 0.03;
  const h = (1 - gap * (rows - 1)) / rows;
  return Array.from({ length: rows }, (_, i) => {
    const y = i * (h + gap);
    const [x0, x1] = i % 2 ? [0.07, 1] : [0, 0.93];
    return `M${x0},${r(y)} H${x1} V${r(y + h)} H${x0} Z`;
  }).join(" ");
}

function tiles(): string {
  const s = 0.485;
  return [
    [0, 0],
    [1 - s, 0],
    [0, 1 - s],
    [1 - s, 1 - s],
  ]
    .map(([x, y]) => `M${r(x)},${r(y)} H${r(x + s)} V${r(y + s)} H${r(x)} Z`)
    .join(" ");
}

const circle = (cx: number, cy: number, rad: number) =>
  `M${r(cx - rad)},${r(cy)} A${rad},${rad} 0 1,0 ${r(cx + rad)},${r(cy)} A${rad},${rad} 0 1,0 ${r(cx - rad)},${r(cy)} Z`;

const HOUSE: TradeShape = { path: "M0.5,0 L0.74,0.18 L0.74,0.06 L0.86,0.06 L0.86,0.27 L1,0.38 L1,1 L0,1 L0,0.38 Z", aspect: 0.86 };
const DROP: TradeShape = {
  path: "M0.5,0 C0.5,0 0.04,0.46 0.04,0.67 C0.04,0.87 0.25,1 0.5,1 C0.75,1 0.96,0.87 0.96,0.67 C0.96,0.46 0.5,0 0.5,0 Z",
  aspect: 0.8,
};

export const SHAPES: Record<Industry, TradeShape> = {
  hvac: { path: circle(0.5, 0.5, 0.5), aspect: 1 },
  plumbing: DROP,
  roofing: HOUSE,
  electrical: {
    path: "M0.5,0 C0.78,0 1,0.22 1,0.5 C1,0.67 0.91,0.78 0.8,0.86 L0.8,1 L0.2,1 L0.2,0.86 C0.09,0.78 0,0.67 0,0.5 C0,0.22 0.22,0 0.5,0 Z",
    aspect: 0.8,
  },
  "pest-control": { path: "M0.5,0 L1,0.12 L1,0.5 C1,0.78 0.76,0.92 0.5,1 C0.24,0.92 0,0.78 0,0.5 L0,0.12 Z", aspect: 0.86 },
  painting: {
    path: "M0.04,0.1 C0.22,0.02 0.52,0.08 0.97,0.03 C0.99,0.32 0.93,0.62 0.98,0.95 C0.62,0.99 0.31,0.92 0.03,0.97 C0.07,0.7 0,0.4 0.04,0.1 Z",
    aspect: 0.86,
  },
  decks: { path: planks(5), aspect: 1.05 },
  remodeling: HOUSE,
  landscaping: { path: "M0.06,0.94 C0.01,0.5 0.3,0.04 0.98,0.02 C0.99,0.6 0.6,0.99 0.06,0.94 Z", aspect: 1 },
  "garage-doors": { path: "M0,0.2 C0,0.09 0.09,0 0.2,0 L0.8,0 C0.91,0 1,0.09 1,0.2 L1,1 L0,1 Z", aspect: 1.1 },
  flooring: { path: tiles(), aspect: 1 },
  handyman: HOUSE,
  cleaning: { path: `${circle(0.42, 0.57, 0.42)} ${circle(0.83, 0.2, 0.17)} ${circle(0.92, 0.58, 0.08)}`, aspect: 1 },
  "carpet-cleaning": { path: "M0.07,0 H0.93 Q1,0 1,0.07 V0.93 Q1,1 0.93,1 H0.07 Q0,1 0,0.93 V0.07 Q0,0 0.07,0 Z", aspect: 1.25 },
  "junk-removal": { path: "M0,0.3 L0.12,0.07 L0.42,0.19 L0.5,0.3 L0.58,0.19 L0.88,0.07 L1,0.3 L0.93,1 L0.07,1 Z", aspect: 1 },
  "tree-service": {
    path: "M0.5,0 C0.67,0 0.79,0.09 0.84,0.21 C0.94,0.25 1,0.37 1,0.49 C1,0.65 0.88,0.77 0.72,0.77 L0.6,0.77 L0.6,1 L0.4,1 L0.4,0.77 L0.28,0.77 C0.12,0.77 0,0.65 0,0.49 C0,0.37 0.06,0.25 0.16,0.21 C0.21,0.09 0.33,0 0.5,0 Z",
    aspect: 0.9,
  },
  "pressure-washing": DROP,
  fencing: { path: pickets(5, 0.16), aspect: 1 },
};
