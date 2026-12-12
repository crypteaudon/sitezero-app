import "server-only";

/** Reads a setting, ignoring stray whitespace or quotes picked up when pasting it in. */
const env = (name: string) => (process.env[name] ?? "").trim().replace(/^["']+|["']+$/g, "").trim();

/** Server-side settings. Every external service is optional so the app runs in demo mode locally. */
export const config = {
  supabaseUrl: env("SUPABASE_URL").replace(/\/+$/, ""),
  supabaseServiceKey: env("SUPABASE_SERVICE_ROLE_KEY"),
  googlePlacesKey: env("GOOGLE_PLACES_API_KEY"),
  /** Claude rewrites copy from a business's current website. Optional. */
  anthropicKey: env("ANTHROPIC_API_KEY"),
  anthropicModel: env("ANTHROPIC_MODEL") || "claude-haiku-5-5",
  /** Days a free preview stays online before it shows the "expired" page */
  previewDays: Number(process.env.PREVIEW_DAYS ?? 14),
};

export const hasSupabase = () => Boolean(config.supabaseUrl && config.supabaseServiceKey);
export const hasPlaces = () => Boolean(config.googlePlacesKey);
export const hasClaude = () => Boolean(config.anthropicKey);
