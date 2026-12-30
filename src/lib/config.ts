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
  // AI visibility report: each assistant is checked only when its key is set.
  openaiKey: env("OPENAI_API_KEY"),
  openaiSearchModel: env("OPENAI_SEARCH_MODEL") || "gpt-5-search-api",
  geminiKey: env("GEMINI_API_KEY"),
  geminiModel: env("GEMINI_MODEL") || "gemini-3.5-flash",
  perplexityKey: env("PERPLEXITY_API_KEY"),
  perplexityModel: env("PERPLEXITY_MODEL") || "sonar",
  /** Signs dashboard sessions. Optional: falls back to a key derived from the Supabase service key. */
  sessionSecret: env("SESSION_SECRET"),
  /** GoHighLevel Marketplace app: Shared Secret that decrypts the signed-in user's details */
  ghlSharedSecret: env("GHL_APP_SHARED_SECRET"),
  /** Connecting customer domains: a Vercel token with access to the sitezero-app project */
  vercelToken: env("VERCEL_TOKEN"),
  vercelProjectId: env("VERCEL_PROJECT_ID") || "prj_e7O5y6iC1bSPWRMQxGneqNUdTmPE",
  vercelTeamId: env("VERCEL_TEAM_ID") || "team_Wyw7sXrZcxrqRlc2jou5ElcY",
  /** Days a free preview stays online before it shows the "expired" page */
  previewDays: Number(process.env.PREVIEW_DAYS ?? 14),
};

export const hasSupabase = () => Boolean(config.supabaseUrl && config.supabaseServiceKey);
export const hasPlaces = () => Boolean(config.googlePlacesKey);
export const hasClaude = () => Boolean(config.anthropicKey);
export const hasVercelDomains = () => Boolean(config.vercelToken);
export const hasGhlSso = () => Boolean(config.ghlSharedSecret);
