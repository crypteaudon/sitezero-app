/**
 * Public URL helpers. NEXT_PUBLIC_ values are readable on both server and client.
 *
 * NEXT_PUBLIC_APP_DOMAIN       the SiteZero app itself, e.g. "app.mysitezero.com"
 * NEXT_PUBLIC_PREVIEW_DOMAIN   wildcard domain for customer previews, e.g. "sitezero.site"
 *                              -> https://joes-plumbing.sitezero.site
 * Without a preview domain, previews use the path form /s/<slug> on the app domain.
 */
export const APP_DOMAIN = process.env.NEXT_PUBLIC_APP_DOMAIN ?? "";
export const PREVIEW_DOMAIN = process.env.NEXT_PUBLIC_PREVIEW_DOMAIN ?? "";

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
