/**
 * Public URL helpers. NEXT_PUBLIC_ values are readable on both server and client.
 *
 * NEXT_PUBLIC_APP_DOMAIN       the SiteZero app itself, e.g. "app.mysitezero.com"
 * NEXT_PUBLIC_PREVIEW_DOMAIN   wildcard domain for customer previews, e.g. "sitezero.site"
 *                              -> https://joes-plumbing.sitezero.site
 * Without a preview domain, previews use the path form /s/<slug> on the app domain.
 */
// SiteZero's own domain. Defaults to mysitezero.com on the production deployment; preview
// deployments and local dev leave it empty (every host is then the app).
export const APP_DOMAIN =
  process.env.NEXT_PUBLIC_APP_DOMAIN || (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? "mysitezero.com" : "");
export const PREVIEW_DOMAIN = process.env.NEXT_PUBLIC_PREVIEW_DOMAIN ?? "";

/** The app's own origin, for absolute links (canonical URLs, sitemaps). */
export const APP_ORIGIN = APP_DOMAIN
  ? `https://${APP_DOMAIN}`
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000";

/**
 * Where a customer site lives: its own domain once live, otherwise its preview address.
 * Always absolute, so links work whichever host a page was reached on.
 */
export function siteUrl(site: { slug: string; status: string; customDomain?: string | null }): string {
  if (site.customDomain && site.status === "active") return `https://${site.customDomain}`;
  if (PREVIEW_DOMAIN) return `https://${site.slug}.${PREVIEW_DOMAIN}`;
  return `${APP_ORIGIN}${previewPath(site.slug)}`;
}

export function previewPath(slug: string): string {
  return `/s/${slug}`;
}

export function previewUrl(slug: string): string {
  if (PREVIEW_DOMAIN) return `https://${slug}.${PREVIEW_DOMAIN}`;
  if (APP_DOMAIN) return `https://${APP_DOMAIN}${previewPath(slug)}`;
  return previewPath(slug);
}

export function claimUrl(slug: string, token?: string): string {
  const base = APP_DOMAIN ? `https://${APP_DOMAIN}` : "";
  return `${base}/claim/${slug}${token ? `?t=${encodeURIComponent(token)}` : ""}`;
}

export function photoUrl(name: string, width = 1200): string {
  return `/api/photo?name=${encodeURIComponent(name)}&w=${width}`;
}
