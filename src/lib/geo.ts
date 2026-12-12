import "server-only";
import { headers } from "next/headers";

/** Approximate visitor location from Vercel's IP geolocation headers. Never stored. */
export interface VisitorLocation {
  city: string;
  region?: string;
  lat?: number;
  lng?: number;
}

export async function getVisitorLocation(): Promise<VisitorLocation | null> {
  const h = await headers();
  const raw = h.get("x-vercel-ip-city");
  if (!raw) return null;
  const city = decodeURIComponent(raw).trim();
  if (!city) return null;
  // Only use it for US visitors; that's who SiteZero serves.
  const country = h.get("x-vercel-ip-country");
  if (country && country !== "US") return null;
  const lat = Number(h.get("x-vercel-ip-latitude"));
  const lng = Number(h.get("x-vercel-ip-longitude"));
  return {
    city,
    region: h.get("x-vercel-ip-country-region") ?? undefined,
    lat: Number.isFinite(lat) && lat !== 0 ? lat : undefined,
    lng: Number.isFinite(lng) && lng !== 0 ? lng : undefined,
  };
}
