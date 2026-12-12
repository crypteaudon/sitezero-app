import type { Theme } from "../kit";

/**
 * Font pairings for the generated styles. Each entry is the Google Fonts families to load,
 * the display and body stacks, and how the display face should be set.
 */
interface FontPair {
  families: string[];
  display: string;
  body: string;
  displayCase?: "upper" | "normal";
  displayWeight?: number;
  displayTracking?: string;
}

const sans = (name: string) => `'${name}', system-ui, sans-serif`;
const serif = (name: string) => `'${name}', Georgia, serif`;

export const FONTS = {
  bricolage: { families: ["Bricolage+Grotesque:opsz,wght@12..96,400..800"], display: sans("Bricolage Grotesque"), body: sans("Bricolage Grotesque"), displayWeight: 750, displayTracking: "-0.035em" },
  fraunces: { families: ["Fraunces:opsz,wght@9..144,500..700", "Manrope:wght@400;500;600;700;800"], display: serif("Fraunces"), body: sans("Manrope"), displayWeight: 600, displayTracking: "-0.02em" },
  spaceGrotesk: { families: ["Space+Grotesk:wght@400;500;600;700"], display: sans("Space Grotesk"), body: sans("Space Grotesk"), displayWeight: 700, displayTracking: "-0.04em" },
  youngSerif: { families: ["Young+Serif", "Figtree:wght@400;500;600;700;800"], display: serif("Young Serif"), body: sans("Figtree"), displayWeight: 400, displayTracking: "-0.015em" },
  bebas: { families: ["Bebas+Neue", "Work+Sans:wght@400;500;600;700;800"], display: sans("Bebas Neue"), body: sans("Work Sans"), displayCase: "upper", displayWeight: 400, displayTracking: "0.005em" },
  oswald: { families: ["Oswald:wght@500;600;700", "Source+Sans+3:wght@400;500;600;700;800"], display: sans("Oswald"), body: sans("Source Sans 3"), displayCase: "upper", displayWeight: 600, displayTracking: "-0.005em" },
  barlowCondensed: { families: ["Barlow+Condensed:wght@600;700;800", "Barlow:wght@400;500;600;700;800"], display: sans("Barlow Condensed"), body: sans("Barlow"), displayCase: "upper", displayWeight: 800, displayTracking: "-0.01em" },
  instrument: { families: ["Instrument+Serif:ital@0;1", "Instrument+Sans:wght@400;500;600;700"], display: serif("Instrument Serif"), body: sans("Instrument Sans"), displayWeight: 400, displayTracking: "-0.02em" },
  redHat: { families: ["Red+Hat+Display:wght@500;700;800;900", "Red+Hat+Text:wght@400;500;600;700"], display: sans("Red Hat Display"), body: sans("Red Hat Text"), displayWeight: 900, displayTracking: "-0.03em" },
  urbanist: { families: ["Urbanist:wght@400;500;600;700;800;900"], display: sans("Urbanist"), body: sans("Urbanist"), displayWeight: 800, displayTracking: "-0.03em" },
  lexend: { families: ["Lexend:wght@400;500;600;700;800"], display: sans("Lexend"), body: sans("Lexend"), displayWeight: 700, displayTracking: "-0.035em" },
  epilogue: { families: ["Epilogue:wght@400;500;600;700;800;900"], display: sans("Epilogue"), body: sans("Epilogue"), displayWeight: 800, displayTracking: "-0.04em" },
  albert: { families: ["Albert+Sans:wght@400;500;600;700;800;900"], display: sans("Albert Sans"), body: sans("Albert Sans"), displayWeight: 800, displayTracking: "-0.035em" },
  jakarta: { families: ["Plus+Jakarta+Sans:wght@400;500;600;700;800"], display: sans("Plus Jakarta Sans"), body: sans("Plus Jakarta Sans"), displayWeight: 800, displayTracking: "-0.035em" },
  sora: { families: ["Sora:wght@400;500;600;700;800"], display: sans("Sora"), body: sans("Sora"), displayWeight: 700, displayTracking: "-0.04em" },
  outfit: { families: ["Outfit:wght@400;500;600;700;800"], display: sans("Outfit"), body: sans("Outfit"), displayWeight: 700, displayTracking: "-0.03em" },
  unbounded: { families: ["Unbounded:wght@500;600;700", "Onest:wght@400;500;600;700"], display: sans("Unbounded"), body: sans("Onest"), displayWeight: 700, displayTracking: "-0.04em" },
  playfair: { families: ["Playfair+Display:wght@600;700;800", "Karla:wght@400;500;600;700;800"], display: serif("Playfair Display"), body: sans("Karla"), displayWeight: 700, displayTracking: "-0.02em" },
  rubik: { families: ["Rubik:wght@400;500;600;700;800"], display: sans("Rubik"), body: sans("Rubik"), displayWeight: 700, displayTracking: "-0.03em" },
  chivo: { families: ["Chivo:wght@400;500;600;700;800;900"], display: sans("Chivo"), body: sans("Chivo"), displayWeight: 900, displayTracking: "-0.04em" },
  zilla: { families: ["Zilla+Slab:wght@500;600;700", "Karla:wght@400;500;600;700;800"], display: serif("Zilla Slab"), body: sans("Karla"), displayWeight: 700, displayTracking: "-0.015em" },
  bitter: { families: ["Bitter:wght@600;700;800", "Figtree:wght@400;500;600;700;800"], display: serif("Bitter"), body: sans("Figtree"), displayWeight: 700, displayTracking: "-0.02em" },
  robotoSlab: { families: ["Roboto+Slab:wght@600;700;800", "Work+Sans:wght@400;500;600;700"], display: serif("Roboto Slab"), body: sans("Work Sans"), displayWeight: 700, displayTracking: "-0.02em" },
  arvo: { families: ["Arvo:wght@400;700", "Mulish:wght@400;500;600;700;800"], display: serif("Arvo"), body: sans("Mulish"), displayWeight: 700, displayTracking: "-0.02em" },
  alegreya: { families: ["Alegreya:wght@600;700;800", "Alegreya+Sans:wght@400;500;700;800"], display: serif("Alegreya"), body: sans("Alegreya Sans"), displayWeight: 700, displayTracking: "-0.01em" },
  cormorant: { families: ["Cormorant+Garamond:wght@500;600", "Jost:wght@400;500;600"], display: serif("Cormorant Garamond"), body: sans("Jost"), displayWeight: 500, displayTracking: "-0.01em" },
} satisfies Record<string, FontPair>;

export type FontKey = keyof typeof FONTS;

// ---- color helpers ----
const hex = (h: string) => {
  const n = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
};
const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
/** Mix a toward b by t (0..1). */
export const mix = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};
const luminance = (h: string) => {
  const [r, g, b] = hex(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Dark ink or white, whichever reads better on the color. */
export const onColor = (h: string) => (luminance(h) > 0.4 ? "#111111" : "#FFFFFF");

/**
 * A full theme from a few choices. Surface, line and muted are derived from bg and ink so
 * every palette keeps the same contrast relationships.
 */
export function theme(
  font: FontKey,
  c: { bg: string; ink: string; primary: string; accent: string; dark?: string },
  radius = "14px",
): Theme {
  const f: FontPair = FONTS[font];
  const dark = c.dark ?? c.ink;
  return {
    fontsHref: `https://fonts.googleapis.com/css2?${f.families.map((x) => `family=${x}`).join("&")}&display=swap`,
    display: f.display,
    body: f.body,
    displayCase: f.displayCase,
    displayWeight: f.displayWeight,
    displayTracking: f.displayTracking,
    colors: {
      bg: c.bg,
      surface: mix(c.bg, c.ink, 0.05),
      ink: c.ink,
      muted: mix(c.ink, c.bg, 0.36),
      line: mix(c.bg, c.ink, 0.13),
      primary: c.primary,
      onPrimary: onColor(c.primary),
      accent: c.accent,
      dark,
      onDark: "#FFFFFF",
    },
    radius,
  };
}
