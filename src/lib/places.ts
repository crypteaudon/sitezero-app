import "server-only";
import { config, hasPlaces } from "./config";
import { DEMO_PLACES, DEMO_SITES } from "./demo-data";
import { detectIndustry } from "./industries";
import type { BusinessData, Industry } from "./types";
import { cleanBusinessName } from "./business-name";

// Google Places API (New). Docs: https://developers.google.com/maps/documentation/places/web-service/op-overview
const API = "https://places.googleapis.com/v1";

export interface PlaceSummary {
  placeId: string;
  name: string;
  address: string;
  rating?: number;
  reviewCount?: number;
  industry: Industry | null;
}

export interface PlaceDetails {
  placeId: string;
  industry: Industry | null;
  website?: string;
  business: BusinessData;
}

interface GPlace {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  addressComponents?: { longText: string; shortText: string; types: string[] }[];
  nationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  reviews?: {
    rating?: number;
    text?: { text: string };
    authorAttribution?: { displayName?: string };
    relativePublishTimeDescription?: string;
  }[];
  photos?: { name: string }[];
  googleMapsUri?: string;
  location?: { latitude: number; longitude: number };
  types?: string[];
  primaryTypeDisplayName?: { text: string };
  websiteUri?: string;
}

async function places<T>(path: string, init: RequestInit & { fieldMask: string }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": config.googlePlacesKey,
      "X-Goog-FieldMask": init.fieldMask,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Google Places ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

export interface SearchNear {
  /** Bias results to this point (visitor's approximate location) */
  lat?: number;
  lng?: number;
}

/**
 * The city and state for a US ZIP code, e.g. "30082" -> { city: "Smyrna", region: "GA" }.
 * Uses Places text search (the ZIP itself is a place), so no extra Google API is needed.
 */
export async function cityForZip(zip: string): Promise<{ city: string; region?: string } | null> {
  if (!/^\d{5}$/.test(zip) || !hasPlaces()) return null;
  try {
    const data = await places<{ places?: GPlace[] }>("/places:searchText", {
      method: "POST",
      body: JSON.stringify({ textQuery: `${zip}, USA`, pageSize: 3, regionCode: "US" }),
      fieldMask: "places.addressComponents,places.types",
    });
    // The ZIP area itself, not a business that happens to be in it.
    const hit = data.places?.find((p) => p.types?.includes("postal_code")) ?? data.places?.[0];
    if (!hit?.addressComponents?.some((a) => a.types.includes("postal_code") && a.longText === zip)) return null;
    const c = hit.addressComponents;
    const part = (type: string, short = false) => {
      const hit = c.find((a) => a.types.includes(type));
      return hit ? (short ? hit.shortText : hit.longText) : undefined;
    };
    const city = part("locality") ?? part("postal_town") ?? part("sublocality") ?? part("neighborhood");
    return city ? { city, region: part("administrative_area_level_1", true) } : null;
  } catch {
    return null;
  }
}

export async function searchPlaces(query: string, near?: SearchNear): Promise<PlaceSummary[]> {
  const q = query.trim();
  if (!q) return [];

  if (!hasPlaces()) {
    const needle = q.toLowerCase();
    const hits = DEMO_PLACES.filter((p) => `${p.name} ${p.address}`.toLowerCase().includes(needle.split(" ")[0]));
    return hits.length ? hits : DEMO_PLACES;
  }

  const data = await places<{ places?: GPlace[] }>("/places:searchText", {
    method: "POST",
    body: JSON.stringify({
      textQuery: q,
      pageSize: 6,
      regionCode: "US",
      // Many contractors hide their address and list only a service area. Without this,
      // Google leaves them out of results entirely.
      includePureServiceAreaBusinesses: true,
      ...(near?.lat !== undefined && near?.lng !== undefined
        ? { locationBias: { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 50000 } } }
        : {}),
    }),
    fieldMask:
      "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.types,places.primaryTypeDisplayName",
  });

  return (data.places ?? []).map((p) => ({
    placeId: p.id,
    name: cleanBusinessName(p.displayName?.text ?? "Unnamed business"),
    address: p.formattedAddress ?? "",
    rating: p.rating,
    reviewCount: p.userRatingCount,
    industry: detectIndustry({ types: p.types, category: p.primaryTypeDisplayName?.text, name: p.displayName?.text, query: q }),
  }));
}

export async function getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  if (placeId.startsWith("demo:")) {
    const demo = DEMO_SITES.find((s) => `demo:${s.slug}` === placeId);
    return demo ? { placeId, industry: demo.industry, business: structuredClone(demo.business) } : null;
  }
  if (!hasPlaces()) return null;

  const p = await places<GPlace>(`/places/${encodeURIComponent(placeId)}`, {
    method: "GET",
    fieldMask: [
      "id",
      "displayName",
      "formattedAddress",
      "addressComponents",
      "nationalPhoneNumber",
      "rating",
      "userRatingCount",
      "regularOpeningHours.weekdayDescriptions",
      "reviews",
      "photos",
      "googleMapsUri",
      "location",
      "types",
      "primaryTypeDisplayName",
      "websiteUri",
    ].join(","),
  });

  const part = (type: string, short = false) => {
    const c = p.addressComponents?.find((a) => a.types.includes(type));
    return c ? (short ? c.shortText : c.longText) : undefined;
  };
  const streetNumber = part("street_number");
  const route = part("route");

  const business: BusinessData = {
    name: cleanBusinessName(p.displayName?.text ?? "Your Business"),
    phone: p.nationalPhoneNumber,
    formattedAddress: p.formattedAddress,
    street: [streetNumber, route].filter(Boolean).join(" ") || undefined,
    city: part("locality") ?? part("postal_town") ?? part("sublocality"),
    region: part("administrative_area_level_1", true),
    postalCode: part("postal_code"),
    rating: p.rating,
    reviewCount: p.userRatingCount,
    hours: p.regularOpeningHours?.weekdayDescriptions,
    // Keep only reviews with text and 4+ stars; Google returns at most 5.
    reviews: (p.reviews ?? [])
      .filter((r) => (r.rating ?? 0) >= 4 && r.text?.text)
      .map((r) => ({
        author: r.authorAttribution?.displayName ?? "Google reviewer",
        rating: r.rating ?? 5,
        text: r.text!.text,
        when: r.relativePublishTimeDescription,
      })),
    photos: (p.photos ?? []).slice(0, 6).map((ph) => ph.name),
    googleMapsUri: p.googleMapsUri,
    lat: p.location?.latitude,
    lng: p.location?.longitude,
    category: p.primaryTypeDisplayName?.text,
  };

  return {
    placeId: p.id,
    website: p.websiteUri,
    industry: detectIndustry({ types: p.types, category: business.category, name: business.name }),
    business,
  };
}

/** Streams a Google Places photo without exposing the API key to the browser. */
export async function fetchPlacePhoto(name: string, width: number): Promise<Response | null> {
  if (!hasPlaces() || !/^places\/[^/]+\/photos\/[^/]+$/.test(name)) return null;
  const w = Math.min(Math.max(Math.round(width) || 1200, 200), 1600);
  const res = await fetch(`${API}/${name}/media?maxWidthPx=${w}&key=${config.googlePlacesKey}`, {
    signal: AbortSignal.timeout(10_000),
  });
  return res.ok ? res : null;
}
