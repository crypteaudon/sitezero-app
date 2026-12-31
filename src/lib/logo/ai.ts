import "server-only";
import { INDUSTRY_PROFILES } from "../industries";
import { callTool } from "../research/claude";
import { contrast } from "./brand";
import { cleanConfig, optionsFor } from "./builder";
import { ICONS, TRADE_ICONS } from "./icons";
import { CROSS_TOOLS } from "./types";
import { CARD_INTENT, USES, vibeById } from "./vibes";
import { STYLE_NOTES, drawLogo, onBackground } from "./draw";
import { cleanSymbol, symbolAt } from "./symbol";
import { png } from "./render";
import { imageBlock, logoFromLink } from "./look";
import { letteringFor } from "./options";
import { RECRAFT_MODELS, markPrompt, pool, recraftOn, recraftSymbols, recraftVariations, toSymbol } from "./recraft";
import type { BuilderInput, LogoConfig } from "./types";

/**
 * Turns the creative brief into six logo directions. Claude chooses from the generator's real
 * settings (type, lettering, icon, shape, colors) and says in one line why each fits the brief;
 * the drawing itself is ours. Falls back to the plain generator if Claude is unavailable.
 */
const TOOL = {
  name: "logo_directions",
  description: "Eight logo directions for a small home-service business: settings for the lettering and layout, plus a custom symbol you draw.",
  input_schema: {
    type: "object",
    properties: {
      options: {
        type: "array",
        minItems: 8,
        maxItems: 8,
        items: {
          type: "object",
          properties: {
            type: { enum: ["combination", "lettermark", "wordmark", "stack", "emblem", "boxed"], description: "combination = symbol beside, after or above the name (or built into it with integrate=swap); lettermark = initials mark beside the name; wordmark = name only, one line; stack = big bold name on one or two centered lines with the trade between thin rules and an optional motto (the classic typographic trade logo); emblem = badge: retro=true gives the vintage trade badge (nested rings, curved trade text on top, symbol or crossed tools, a ribbon banner with the name), ring=true a round seal, otherwise a shield or circle; boxed = name knocked out of a solid block, like a patch." },
            retro: { type: "boolean", description: "Emblem only: vintage trade badge with a ribbon banner. Great for rugged and classic vibes, trucks and shirts." },
            motto: { type: "string", description: "Short line for retro badges and stacks: their tagline or a plain phrase from the brief (like \"Residential & Commercial\"). Never invent facts such as a founding year or awards." },
            crossed: { type: "array", items: { enum: [...CROSS_TOOLS] }, minItems: 2, maxItems: 2, description: "Retro badges only, for trades that use these tools: two solid tools crossed in an X (like hammer + wrench), instead of a symbol." },
            style: { enum: Object.keys(STYLE_NOTES), description: Object.entries(STYLE_NOTES).map(([k, v]) => `${k} = ${v}`).join("; ") },
            face: { type: "integer", minimum: 0, maximum: 7, description: "Which typeface within the style (0 = main; others listed in order in the style notes)." },
            case: { enum: ["upper", "lower", "title"], description: "upper = ALL CAPS, lower = all lowercase, title = as the name is written." },
            flourish: { enum: ["none", "bar", "swoosh", "roofline", "peaks"], description: "Shape with the name: bar or swoosh under it; roofline or mountain peaks over it." },
            ring: { type: "boolean", description: "Emblem only: round seal with curved text." },
            integrate: { enum: ["swap", "free", "boxed"], description: "Combination and lettermark: swap = the icon replaces the letter o inside the name (one integrated mark; only if the name has an o); free = icon or initials stand on their own beside the name, no container; boxed = icon in a solid shape." },
            icon: { enum: Object.keys(ICONS) },
            shape: { enum: ["rounded", "circle", "hex", "shield"] },
            layout: { enum: ["inline", "stacked", "right"], description: "inline = mark left of the name; right = mark after the name; stacked = mark above the name." },
            sub: { type: "string", description: "Leave empty: the drawer splits trade words like \"Painting Co.\" onto the second line by itself. Only when the name has no trade words, you may put the owner's tagline here if it is 30 characters or fewer." },
            primary: { type: "string", description: "Main color, #RRGGBB." },
            accent: { type: "string", description: "Accent color, #RRGGBB, clearly different from primary." },
            ink: { type: "string", description: "Near-black text color, #RRGGBB." },
            concept: { type: "string", description: "The idea in 2–5 words, like \"leaf that is also a road\"." },
            symbol: { type: "string", description: "Your own custom symbol for this concept (leave empty for name-only wordmarks): SVG elements only (path, circle, rect, ellipse, polygon, polyline, line, g) on a 100×100 grid, no <svg> wrapper. Colors only through fill/stroke tokens: primary, accent, ink, white, none. 2–10 shapes, bold and geometric, consistent weights, readable at 32 px, works in one color. Original: never a copy of any brand's mark." },
            mark_prompt: { type: "string", description: "For every option with a symbol: a precise brief for the illustrator who draws the final mark (40–80 words). Say exactly what is drawn, how the two ideas merge, which parts are solid and which are cut out in negative space, the overall silhouette, and the mood. No business name or words in the mark (a single initial only if the concept is built on it). Never describe or name another brand's logo." },
            why: { type: "string", description: "One plain sentence (under 20 words) tying this option to the owner's brief. No promises about results." },
          },
          required: ["type", "style", "face", "icon", "shape", "layout", "case", "flourish", "primary", "accent", "ink", "why"],
        },
      },
    },
    required: ["options"],
  },
} as const;

export async function designOptions(
  input: BuilderInput,
  round: 1 | 2,
  feedback?: { notes: string; liked: LogoConfig[] },
  previous?: LogoConfig[],
): Promise<{ configs: LogoConfig[]; reasons: string[] }> {
  const b = input.brief;
  const L = letteringFor(input);
  const picked = [...input.types.map((t) => `style-${t}`), ...(b?.vibes ?? []).map((v) => `vibe-${v}`)];
  const intents = picked.map((k) => CARD_INTENT[k]).filter(Boolean);
  const lines = [
    `Business name on the logo: ${input.name}`,
    b?.tagline ? `Tagline: ${b.tagline}` : "",
    `Trade: ${INDUSTRY_PROFILES[input.industry as keyof typeof INDUSTRY_PROFILES]?.label ?? input.industry}`,
    `Icons that suit the trade: ${(TRADE_ICONS[input.industry] ?? []).join(", ") || "house, check"}`,
    input.types.length ? `Logo types they picked: ${input.types.join(", ")}. Use ONLY these types, spread evenly.` : "Logo types: show a mix",
    input.style ? `Lettering style they picked: ${input.style} (use it for most options)` : "",
    `Colors they picked: main ${input.palette.primary}, accent ${input.palette.accent} (use these for at least 4 options; others may try a close variation)`,
    "Choose icons that fit the trade and what they said about themselves.",
    b?.different ? `Why homeowners pick them: ${b.different}` : "",
    b?.vibes.length ? `Vibe: ${b.vibes.map((v) => vibeById(v)?.label).filter(Boolean).join(" + ")}. Lettering MUST match: use only these style + case pairs: ${L.styles.map((st) => `${st} (${L.casesFor(st).join("/")})`).join(", ")}.` : "",
    intents.length ? `What their card picks mean (design intent, not things to copy): ${intents.join("; ")}` : "",
    b?.designerColors ? `Colors: designer's choice (ignore the colors above). Good sets for this vibe (main, accent, text): ${L.palettes.map((p) => p.join("/")).join("; ") || "your pick"}` : "",
    b?.uses.length ? `Where it goes first: ${b.uses.map((u) => { const x = USES.find((y) => y.id === u); return x ? `${x.label} (${x.note.toLowerCase()})` : ""; }).filter(Boolean).join("; ")}` : "",
    b?.avoid ? `Hard no's: ${b.avoid}` : "",
    b?.story ? `The story behind the name (a great source for the symbol): ${b.story}` : "",
    b?.existing ? `Their current logo is attached. ${b.existing.use === "refresh" ? "Refresh it: keep what people recognize (its main idea and colors) and modernize the craft." : b.existing.use === "keep" ? "Keep its colors; new symbol and lettering are welcome." : "Start fresh: do not reuse its symbol or colors."}` : "",
    b?.competitors?.length ? `Competitors' logos are attached where we could find them (${b.competitors.join(", ")}). Stand apart: avoid their colors, symbols and layouts.` : "",
    round === 2 && previous ? `This is round 2. Round 1 showed: ${previous.map((c) => `${c.type}/${c.style}/${c.icon}/${c.shape}`).join("; ")}. Make all six clearly different from those.` : "",
    feedback?.liked.length ? `They liked these from round 1 (keep what works, vary the rest): ${feedback.liked.map((c) => `${c.type}/${c.style}/${c.icon}/${c.shape}/${c.primary}`).join("; ")}` : "",
    feedback?.notes ? `What they want changed: ${feedback.notes}` : "",
  ].filter(Boolean);
  const out = (await callTool({
    system:
      "You are a senior logo designer for small local home-service businesses. Choose six DIFFERENT design concepts from the allowed settings only. " +
      "The owner's picks are intent, not instructions to copy: a brand they liked shows the kind of mark they want, never shapes to reproduce. " +
      "Follow these principles: simple enough to read as a small icon and on a truck; memorable, with no generic swooshes, globes or clip art; timeless rather than trendy; " +
      "versatile in a horizontal layout; quality lettering that fits the personality; at most two colors plus a dark neutral, with one hero color; " +
      "still works in one color, black or white; optically balanced; and true to the business. " +
      "Use flourishes rarely, only when they add meaning (peaks for outdoor work, a roofline for home work). " +
      "Proven trade-logo patterns to draw on: letter and object merged (a hammer forming the top of an A, an L that becomes a pipe and faucet, a P shaped like a house, a sparkle dotting an i); " +
      "a solid house or roof silhouette with the initial or a tool cut out in negative space; vintage badges with curved text, crossed tools and a ribbon banner; " +
      "big stacked condensed type with the trade between rules. Symbols are SOLID filled shapes with negative space, not thin outlines. " +
      "Size the symbol to the lettering and keep weights matched. Two colors at most; light on dark is fine. " +
      "Respect anything they said to avoid. Keep primary and ink dark enough for white text. " +
      "Pick icons from the trade and what they said about themselves (24/7 or fast: bolt or clock; family: house or heart; eco: leaf or sprout). " +
      "Draw a custom symbol for every option except plain wordmarks. Great small-business symbols merge two ideas into one simple shape " +
      "(the trade plus what makes them different, or the trade plus an initial): a roofline that forms a checkmark, a leaf whose vein is a road, " +
      "a water drop with a wrench cut out in negative space, a house formed from the owner's initial. Avoid clip art and the obvious lone house, leaf or wrench. " +
      "Build symbols from clean geometry on the 100×100 grid with even margins, solid fills or one consistent stroke width, and use negative space with white fills. " +
      "Six of the eight should be strong; vary the concepts widely — not every mark should be a house. " +
      "A professional illustrator draws the final symbol from your mark_prompt, so make each mark_prompt vivid and exact; your own symbol is the sketch. " +
      "In 'why', describe exactly what is drawn and tie it to their brief. " +
      "Answer only by calling the logo_directions tool once with all eight options.",
    user: [{ type: "text", text: lines.join("\n") }, ...(await briefImages(input))],
    tool: TOOL as never,
    maxTokens: 12000,
    timeoutMs: 150_000,
    model: process.env.LOGO_MODEL?.trim() || "claude-opus-5-5",
    autoTool: true,
  })) as { options?: Record<string, unknown>[] } | null;

  const configs: LogoConfig[] = [];
  const reasons: string[] = [];
  const prompts: string[] = [];
  for (const o of out?.options ?? []) {
    const c = cleanConfig({ ...o, name: input.name, sub: (o.sub as string) || "" });
    if (c && c.symbol && c.type === "combination" && !c.integrate) c.integrate = "free";
    // White marks must read on the main color unless it's the owner's own pick.
    if (!c || ((b?.designerColors || c.primary !== input.palette.primary.toUpperCase()) && contrast(c.primary, "#FFFFFF") < 3)) continue;
    // Logo types are the owner's call: anything outside their picks (and each pick's close variants) moves to one they picked.
    const FAMILY: Record<string, string[]> = { wordmark: ["wordmark", "stack", "boxed"], emblem: ["emblem", "boxed"], combination: ["combination"], lettermark: ["lettermark"] };
    const allowed = input.types.flatMap((t) => FAMILY[t] ?? [t]);
    if (input.types.length && !allowed.includes(c.type)) c.type = input.types[configs.length % input.types.length]!;
    if (c.type !== "emblem") { delete c.ring; delete c.retro; delete c.crossed; }
    if (b?.vibes.length) {
      if (!L.styles.includes(c.style)) c.style = L.styles[0]!;
      const sc = L.casesFor(c.style);
      if (c.case && !sc.includes(c.case) && c.type !== "emblem") c.case = sc[0]!;
    }
    configs.push(c);
    reasons.push(String(o.why ?? "").slice(0, 160));
    prompts.push(String(o.mark_prompt ?? "").slice(0, 900));
  }
  // Fill any gap with the plain generator so there are always six.
  if (configs.length < 6) {
    for (const c of optionsFor(input, round)) {
      if (configs.length >= 6) break;
      configs.push(c);
      reasons.push("");
    }
  }
  await artFromRecraft(configs, prompts, input);
  await redrawSymbols(configs.filter((c) => c.art !== "recraft"));
  if (configs.length > 6) {
    const picked = await reviewOptions(configs, lines.join("\n"));
    if (picked) return { configs: picked.map((p) => configs[p.index]!), reasons: picked.map((p) => p.caption) };
  }
  return { configs: configs.slice(0, 6), reasons: reasons.slice(0, 6) };
}


const REVIEW_TOOL = {
  name: "pick_best",
  description: "Pick the six best logo options and caption them.",
  input_schema: {
    type: "object",
    properties: {
      picks: {
        type: "array",
        minItems: 6,
        maxItems: 6,
        items: {
          type: "object",
          properties: {
            index: { type: "integer", description: "Option number (0-based, as labeled)." },
            caption: { type: "string", description: "One plain sentence describing exactly what is visible and why it fits the brief. Under 25 words." },
          },
          required: ["index", "caption"],
        },
      },
    },
    required: ["picks"],
  },
} as const;

/**
 * Looks at the drawn options like a design director: drops weak or broken ones (cramped, unreadable,
 * muddled symbol, off-brief) and writes captions from what is actually on screen.
 */
async function reviewOptions(configs: LogoConfig[], brief: string): Promise<{ index: number; caption: string }[] | null> {
  const content: unknown[] = [{ type: "text", text: `Brief:\n${brief}\n\nHere are ${configs.length} logo options, numbered from 0.` }];
  configs.forEach((c, i) => {
    const img = png(onBackground(drawLogo(c), "#FFFFFF", 40).svg, 700).toString("base64");
    content.push({ type: "text", text: `Option ${i}:` }, { type: "image", source: { type: "base64", media_type: "image/png", data: img } });
  });
  content.push({ type: "text", text: "Pick the six strongest, best first. Judge: reads clearly at small size, symbol is clear and meaningful (not clip art, not muddled), lettering suits the vibe, balanced spacing, fits the brief. Prefer variety." });
  const out = (await callTool({
    system: "You are a demanding brand design director reviewing logo concepts for a small home-service business. Be strict about craft.",
    user: content,
    tool: REVIEW_TOOL as never,
    maxTokens: 1500,
    timeoutMs: 60_000,
    model: process.env.LOGO_REVIEW_MODEL?.trim() || "claude-sonnet-5-5",
  })) as { picks?: { index: number; caption: string }[] } | null;
  const seen = new Set<number>();
  const picks = (out?.picks ?? []).filter((p) => Number.isInteger(p.index) && p.index >= 0 && p.index < configs.length && !seen.has(p.index) && seen.add(p.index));
  return picks.length === 6 ? picks.map((p) => ({ index: p.index, caption: String(p.caption).slice(0, 200) })) : null;
}

const REFINE_TOOL = {
  name: "logo_refinements",
  description: "Three polished versions of one logo concept the owner liked.",
  input_schema: {
    type: "object",
    properties: { options: { ...TOOL.input_schema.properties.options, minItems: 3, maxItems: 3 } },
    required: ["options"],
  },
} as const;

/**
 * Polishes one option the owner liked: same idea, better craft. Claude sees the drawn logo and its
 * settings, then returns three refined versions (cleaner symbol, better balance, sharper color).
 */
export async function refineOption(input: BuilderInput, base: LogoConfig, note: string): Promise<{ configs: LogoConfig[]; reasons: string[] } | null> {
  const art = base.art === "recraft" ? refineArt(base, note) : Promise.resolve([] as string[]);
  const img = png(onBackground(drawLogo(base), "#FFFFFF", 40).svg, 800).toString("base64");
  const L = letteringFor(input);
  const out = (await callTool({
    system:
      "You are a senior logo designer refining one concept a small-business owner liked. Keep the core idea and what makes it recognizable; improve the craft. " +
      "Redraw the custom symbol with cleaner geometry on the 100×100 grid: even margins, consistent weights, crisp negative space, no stray or overlapping bits, readable at 32 px. " +
      "Check balance between symbol and name, letter case and typeface fit, and color: one hero color plus at most one accent, strong contrast, works in one color. " +
      "Return three versions: 1) the same concept, polished; 2) polished with a stronger lockup (layout, size or typeface within the same style family); 3) polished with a color or detail variation. " +
      "Use the owner's note if given. Respect their logo types and vibe. In 'why', say what you improved in plain words. Answer only by calling the logo_refinements tool.",
    user: [
      { type: "text", text: [`Business: ${input.name}`, `Vibe styles allowed: ${L.styles.join(", ")}`, `Logo types picked: ${input.types.join(", ") || "any"}`, note ? `Owner's note: ${note}` : "", `Current settings: ${JSON.stringify(base)}`].filter(Boolean).join("\n") },
      { type: "image", source: { type: "base64", media_type: "image/png", data: img } },
    ],
    tool: REFINE_TOOL as never,
    maxTokens: 8000,
    timeoutMs: 150_000,
    model: process.env.LOGO_MODEL?.trim() || "claude-opus-5-5",
    autoTool: true,
  })) as { options?: Record<string, unknown>[] } | null;
  const configs: LogoConfig[] = [];
  const reasons: string[] = [];
  for (const o of out?.options ?? []) {
    const c = cleanConfig({ ...o, name: input.name, sub: (o.sub as string) || "" });
    if (!c) continue;
    if (input.types.length && !input.types.includes(c.type)) c.type = base.type;
    if (!c.symbol && base.symbol && c.type !== "wordmark") c.symbol = base.symbol;
    if (base.art === "recraft" && c.type !== "wordmark") { c.symbol = base.symbol; c.art = "recraft"; }
    if (c.type === "combination" && c.symbol && !c.integrate) c.integrate = base.integrate ?? "free";
    configs.push(c);
    reasons.push(String(o.why ?? "").slice(0, 200));
  }
  // Recraft's polished versions of the symbol replace the copied one, one per refined option.
  const polished = await art;
  configs.slice(0, 3).forEach((c, i) => {
    if (polished[i] && c.type !== "wordmark") { c.symbol = polished[i]; c.art = "recraft"; }
  });
  return configs.length ? { configs: configs.slice(0, 3), reasons: reasons.slice(0, 3) } : null;
}

/** The owner's current logo and competitors' logos, as labeled images for Claude. */
async function briefImages(input: BuilderInput): Promise<unknown[]> {
  const b = input.brief;
  const out: unknown[] = [];
  const [own, ...comps] = await Promise.all([
    b?.existing ? imageBlock(b.existing.url).then((i) => i ?? logoFromLink(b.existing!.url)) : Promise.resolve(null),
    ...(b?.competitors ?? []).map((u) => logoFromLink(u)),
  ]);
  if (own) out.push({ type: "text", text: "Their current logo:" }, own);
  comps.forEach((img, i) => {
    if (img) out.push({ type: "text", text: `Competitor ${i + 1} (${b!.competitors![i]}):` }, img);
  });
  return out;
}

const REDRAW_TOOL = {
  name: "redrawn_symbols",
  description: "Improved versions of the drawn symbols.",
  input_schema: {
    type: "object",
    properties: {
      symbols: {
        type: "array",
        items: {
          type: "object",
          properties: { index: { type: "integer" }, symbol: { type: "string", description: "The improved symbol, same rules as before (SVG shapes on a 100×100 grid with color tokens)." } },
          required: ["index", "symbol"],
        },
      },
    },
    required: ["symbols"],
  },
} as const;

/**
 * Look-and-redraw: Claude sees each custom symbol it drew (big, and inside the logo) and redraws it
 * to fix what looks off: stray bits, uneven weights, muddled shapes, thin lines. Keeps the idea.
 */
async function redrawSymbols(configs: LogoConfig[]): Promise<void> {
  const withSym = configs.map((c, i) => ({ c, i })).filter((x) => x.c.symbol);
  if (!withSym.length) return;
  const content: unknown[] = [{ type: "text", text: "These are the symbols you drew, each shown large and in its logo. Redraw every one to professional quality." }];
  for (const { c, i } of withSym) {
    const big = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="#FFFFFF"/>${c.symbol!.replace(/(fill|stroke)="primary"/g, `$1="${c.primary}"`).replace(/(fill|stroke)="accent"/g, `$1="${c.accent}"`).replace(/(fill|stroke)="ink"/g, `$1="${c.ink}"`).replace(/(fill|stroke)="white"/g, '$1="#FFFFFF"')}</svg>`;
    content.push(
      { type: "text", text: `Symbol ${i} (current code: ${c.symbol}):` },
      { type: "image", source: { type: "base64", media_type: "image/png", data: png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100" fill="${c.primary}">${big.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</svg>`, 360).toString("base64") } },
      { type: "image", source: { type: "base64", media_type: "image/png", data: png(onBackground(drawLogo(c), "#FFFFFF", 30).svg, 600).toString("base64") } },
    );
  }
  const out = (await callTool({
    system:
      "You are a senior logo designer polishing symbols you sketched. For each one: keep the idea, fix what looks off in the picture. " +
      "Make shapes solid and bold with clean negative space; consistent weights; even margins on the 100×100 grid; no stray dots, gaps, overlaps or thin hairlines; " +
      "optically centered; recognizable at 32 px and in one color. Same rules: only path, circle, rect, ellipse, polygon, polyline, line, g; color tokens primary, accent, ink, white, none. " +
      "Answer only by calling the redrawn_symbols tool with every symbol.",
    user: content,
    tool: REDRAW_TOOL as never,
    maxTokens: 10000,
    timeoutMs: 120_000,
    model: process.env.LOGO_MODEL?.trim() || "claude-opus-5-5",
    autoTool: true,
  })) as { symbols?: { index: number; symbol: string }[] } | null;
  for (const r of out?.symbols ?? []) {
    const c = configs[r.index];
    const clean = cleanSymbol(r.symbol);
    if (c && c.symbol && clean) c.symbol = clean;
  }
}

/** Options whose mark should be a symbol (not lettering, crossed tools or a plain name). */
const wantsArt = (c: LogoConfig) => Boolean(c.symbol) && !c.crossed && ["combination", "emblem", "stack"].includes(c.type);

/**
 * Has Recraft draw the final symbol for each concept, from Claude's mark_prompt. Alternates the clean
 * utility model and the more conceptual one. Keeps Claude's own sketch if Recraft fails.
 */
async function artFromRecraft(configs: LogoConfig[], prompts: string[], input: BuilderInput): Promise<void> {
  if (!recraftOn()) return;
  const trade = INDUSTRY_PROFILES[input.industry as keyof typeof INDUSTRY_PROFILES]?.label ?? input.industry;
  const jobs = configs.map((c, i) => ({ c, i, p: prompts[i] })).filter((x) => x.p && wantsArt(x.c));
  await pool(
    jobs.map(({ c, i, p }) => async () => {
      try {
        const [svg] = await recraftSymbols(markPrompt(p!, trade), RECRAFT_MODELS[i % 2]!, 1, c);
        const sym = svg ? toSymbol(svg, c) : undefined;
        if (sym) {
          c.symbol = sym;
          c.art = "recraft";
          if (c.type === "combination" && c.integrate === "swap") c.integrate = "free";
        }
      } catch (err) {
        console.error("recraft symbol:", err);
      }
    }),
    3,
  );
}

/** Three polished versions of a symbol via Recraft image-to-image, or [] if unavailable. */
export async function refineArt(base: LogoConfig, note: string): Promise<string[]> {
  if (!recraftOn() || !base.symbol) return [];
  try {
    const sym = symbolAt(base.symbol, 6, 6, 88, { primary: base.primary, accent: base.accent, ink: base.ink, white: "#FFFFFF" });
    const img = png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="#FFFFFF"/>${sym}</svg>`, 1024).toString("base64");
    const prompt =
      `Polish this logo symbol into a professional flat vector mark: keep the same idea and silhouette, cleaner geometry, balanced weights, crisp negative space, two colors, white background, no text.` +
      (note ? ` Owner's request: ${note}` : "");
    const svgs = await recraftVariations(`data:image/png;base64,${img}`, prompt, 3, note ? 0.55 : 0.35);
    return svgs.map((s) => toSymbol(s, base)).filter((s): s is string => Boolean(s));
  } catch (err) {
    console.error("recraft refine:", err);
    return [];
  }
}
