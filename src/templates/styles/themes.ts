import type { Theme } from "../kit";
import { sans, serif } from "../fonts";

/**
 * Font pairings for the generated styles: the display and body stacks (self-hosted, see
 * ../fonts) and how the display face should be set.
 */
interface FontPair {
  display: string;
  body: string;
  displayCase?: "upper" | "normal";
  displayWeight?: number;
  displayTracking?: string;
}


export const FONTS = {
  bricolage: { display: sans("Bricolage Grotesque"), body: sans("Bricolage Grotesque"), displayWeight: 750, displayTracking: "-0.035em" },
  fraunces: { display: serif("Fraunces"), body: sans("Manrope"), displayWeight: 600, displayTracking: "-0.02em" },
  spaceGrotesk: { display: sans("Space Grotesk"), body: sans("Space Grotesk"), displayWeight: 700, displayTracking: "-0.04em" },
  youngSerif: { display: serif("Young Serif"), body: sans("Figtree"), displayWeight: 400, displayTracking: "-0.015em" },
  bebas: { display: sans("Bebas Neue"), body: sans("Work Sans"), displayCase: "upper", displayWeight: 400, displayTracking: "0.005em" },
  oswald: { display: sans("Oswald"), body: sans("Source Sans 3"), displayCase: "upper", displayWeight: 600, displayTracking: "-0.005em" },
  barlowCondensed: { display: sans("Barlow Condensed"), body: sans("Barlow"), displayCase: "upper", displayWeight: 800, displayTracking: "-0.01em" },
  instrument: { display: serif("Instrument Serif"), body: sans("Instrument Sans"), displayWeight: 400, displayTracking: "-0.02em" },
  redHat: { display: sans("Red Hat Display"), body: sans("Red Hat Text"), displayWeight: 900, displayTracking: "-0.03em" },
  urbanist: { display: sans("Urbanist"), body: sans("Urbanist"), displayWeight: 800, displayTracking: "-0.03em" },
  lexend: { display: sans("Lexend"), body: sans("Lexend"), displayWeight: 700, displayTracking: "-0.035em" },
  epilogue: { display: sans("Epilogue"), body: sans("Epilogue"), displayWeight: 800, displayTracking: "-0.04em" },
  albert: { display: sans("Albert Sans"), body: sans("Albert Sans"), displayWeight: 800, displayTracking: "-0.035em" },
  jakarta: { display: sans("Plus Jakarta Sans"), body: sans("Plus Jakarta Sans"), displayWeight: 800, displayTracking: "-0.035em" },
  sora: { display: sans("Sora"), body: sans("Sora"), displayWeight: 700, displayTracking: "-0.04em" },
  outfit: { display: sans("Outfit"), body: sans("Outfit"), displayWeight: 700, displayTracking: "-0.03em" },
  unbounded: { display: sans("Unbounded"), body: sans("Onest"), displayWeight: 700, displayTracking: "-0.04em" },
  playfair: { display: serif("Playfair Display"), body: sans("Karla"), displayWeight: 700, displayTracking: "-0.02em" },
  rubik: { display: sans("Rubik"), body: sans("Rubik"), displayWeight: 700, displayTracking: "-0.03em" },
  chivo: { display: sans("Chivo"), body: sans("Chivo"), displayWeight: 900, displayTracking: "-0.04em" },
  zilla: { display: serif("Zilla Slab"), body: sans("Karla"), displayWeight: 700, displayTracking: "-0.015em" },
  bitter: { display: serif("Bitter"), body: sans("Figtree"), displayWeight: 700, displayTracking: "-0.02em" },
  robotoSlab: { display: serif("Roboto Slab"), body: sans("Work Sans"), displayWeight: 700, displayTracking: "-0.02em" },
  arvo: { display: serif("Arvo"), body: sans("Mulish"), displayWeight: 700, displayTracking: "-0.02em" },
  alegreya: { display: serif("Alegreya"), body: sans("Alegreya Sans"), displayWeight: 700, displayTracking: "-0.01em" },
  cormorant: { display: serif("Cormorant Garamond"), body: sans("Jost"), displayWeight: 500, displayTracking: "-0.01em" },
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
