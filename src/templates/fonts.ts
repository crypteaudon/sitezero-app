import {
  Albert_Sans,
  Alegreya,
  Alegreya_Sans,
  Anton,
  Arvo,
  Barlow,
  Barlow_Condensed,
  Bebas_Neue,
  Bitter,
  Bricolage_Grotesque,
  Chivo,
  Cormorant_Garamond,
  DM_Sans,
  DM_Serif_Display,
  Epilogue,
  Figtree,
  Fraunces,
  Instrument_Sans,
  Instrument_Serif,
  Jost,
  Karla,
  Lexend,
  Manrope,
  Mulish,
  Onest,
  Oswald,
  Outfit,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Red_Hat_Display,
  Red_Hat_Text,
  Roboto_Slab,
  Rubik,
  Sora,
  Source_Sans_3,
  Space_Grotesk,
  Unbounded,
  Urbanist,
  Work_Sans,
  Young_Serif,
  Zilla_Slab,
} from "next/font/google";

/*
 * Every font the site designs use, self-hosted by next/font. Each comes with a fallback
 * font sized to match, so headlines don't jump when the real font arrives.
 *
 * preload is off: all designs share this module, and preloading would fetch every font on
 * every site. A page downloads only the files its design actually uses.
 * (next/font needs each call as its own module-level const with literal options.)
 */
const albertSans = Albert_Sans({ subsets: ["latin"], display: "swap", preload: false });
const alegreya = Alegreya({ subsets: ["latin"], display: "swap", preload: false });
const alegreyaSans = Alegreya_Sans({ weight: ["400", "500", "700", "800"], subsets: ["latin"], display: "swap", preload: false });
const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap", preload: false });
const arvo = Arvo({ weight: ["400", "700"], subsets: ["latin"], display: "swap", preload: false });
const barlow = Barlow({ weight: ["400", "500", "600", "700", "800"], subsets: ["latin"], display: "swap", preload: false });
const barlowCondensed = Barlow_Condensed({ weight: ["600", "700", "800"], subsets: ["latin"], display: "swap", preload: false });
const bebasNeue = Bebas_Neue({ weight: "400", subsets: ["latin"], display: "swap", preload: false });
const bitter = Bitter({ subsets: ["latin"], display: "swap", preload: false });
const bricolageGrotesque = Bricolage_Grotesque({ axes: ["opsz"], subsets: ["latin"], display: "swap", preload: false });
const chivo = Chivo({ subsets: ["latin"], display: "swap", preload: false });
const cormorantGaramond = Cormorant_Garamond({ weight: ["500", "600"], subsets: ["latin"], display: "swap", preload: false });
const dMSans = DM_Sans({ axes: ["opsz"], subsets: ["latin"], display: "swap", preload: false });
const dMSerifDisplay = DM_Serif_Display({ weight: "400", subsets: ["latin"], display: "swap", preload: false });
const epilogue = Epilogue({ subsets: ["latin"], display: "swap", preload: false });
const figtree = Figtree({ subsets: ["latin"], display: "swap", preload: false });
const fraunces = Fraunces({ axes: ["opsz"], subsets: ["latin"], display: "swap", preload: false });
const instrumentSans = Instrument_Sans({ subsets: ["latin"], display: "swap", preload: false });
const instrumentSerif = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], display: "swap", preload: false });
const jost = Jost({ subsets: ["latin"], display: "swap", preload: false });
const karla = Karla({ subsets: ["latin"], display: "swap", preload: false });
const lexend = Lexend({ subsets: ["latin"], display: "swap", preload: false });
const manrope = Manrope({ subsets: ["latin"], display: "swap", preload: false });
const mulish = Mulish({ subsets: ["latin"], display: "swap", preload: false });
const onest = Onest({ subsets: ["latin"], display: "swap", preload: false });
const oswald = Oswald({ subsets: ["latin"], display: "swap", preload: false });
const outfit = Outfit({ subsets: ["latin"], display: "swap", preload: false });
const playfairDisplay = Playfair_Display({ subsets: ["latin"], display: "swap", preload: false });
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap", preload: false });
const redHatDisplay = Red_Hat_Display({ subsets: ["latin"], display: "swap", preload: false });
const redHatText = Red_Hat_Text({ subsets: ["latin"], display: "swap", preload: false });
const robotoSlab = Roboto_Slab({ subsets: ["latin"], display: "swap", preload: false });
const rubik = Rubik({ subsets: ["latin"], display: "swap", preload: false });
const sora = Sora({ subsets: ["latin"], display: "swap", preload: false });
const sourceSans3 = Source_Sans_3({ subsets: ["latin"], display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], display: "swap", preload: false });
const unbounded = Unbounded({ subsets: ["latin"], display: "swap", preload: false });
const urbanist = Urbanist({ subsets: ["latin"], display: "swap", preload: false });
const workSans = Work_Sans({ subsets: ["latin"], display: "swap", preload: false });
const youngSerif = Young_Serif({ weight: "400", subsets: ["latin"], display: "swap", preload: false });
const zillaSlab = Zilla_Slab({ weight: ["500", "600", "700"], subsets: ["latin"], display: "swap", preload: false });

const f = {
  "Albert Sans": albertSans,
  Alegreya: alegreya,
  "Alegreya Sans": alegreyaSans,
  Anton: anton,
  Arvo: arvo,
  Barlow: barlow,
  "Barlow Condensed": barlowCondensed,
  "Bebas Neue": bebasNeue,
  Bitter: bitter,
  "Bricolage Grotesque": bricolageGrotesque,
  Chivo: chivo,
  "Cormorant Garamond": cormorantGaramond,
  "DM Sans": dMSans,
  "DM Serif Display": dMSerifDisplay,
  Epilogue: epilogue,
  Figtree: figtree,
  Fraunces: fraunces,
  "Instrument Sans": instrumentSans,
  "Instrument Serif": instrumentSerif,
  Jost: jost,
  Karla: karla,
  Lexend: lexend,
  Manrope: manrope,
  Mulish: mulish,
  Onest: onest,
  Oswald: oswald,
  Outfit: outfit,
  "Playfair Display": playfairDisplay,
  "Plus Jakarta Sans": plusJakartaSans,
  "Red Hat Display": redHatDisplay,
  "Red Hat Text": redHatText,
  "Roboto Slab": robotoSlab,
  Rubik: rubik,
  Sora: sora,
  "Source Sans 3": sourceSans3,
  "Space Grotesk": spaceGrotesk,
  Unbounded: unbounded,
  Urbanist: urbanist,
  "Work Sans": workSans,
  "Young Serif": youngSerif,
  "Zilla Slab": zillaSlab,
};

export type FontName = keyof typeof f;

/** A CSS font-family stack: the self-hosted face, its size-matched fallback, then a generic. */
export const sans = (name: FontName) => `${f[name].style.fontFamily}, system-ui, sans-serif`;
export const serif = (name: FontName) => `${f[name].style.fontFamily}, Georgia, serif`;
export const condensed = (name: FontName) => `${f[name].style.fontFamily}, Impact, sans-serif`;
