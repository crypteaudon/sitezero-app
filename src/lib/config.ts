import "server-only";

/** Server-side settings. Every external service is optional so the app runs in demo mode locally. */
export const config = {
  supabaseUrl: process.env.SUPABASE_URL ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  googlePlacesKey: process.env.GOOGLE_PLACES_API_KEY ?? "",
  /** Days a free preview stays online before it shows the "expired" page */
  previewDays: Number(process.env.PREVIEW_DAYS ?? 14),
};

export const hasSupabase = () => Boolean(config.supabaseUrl && config.supabaseServiceKey);
export const hasPlaces = () => Boolean(config.googlePlacesKey);
