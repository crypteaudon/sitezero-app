import type { NextRequest } from "next/server";
import { fetchPlacePhoto } from "@/lib/places";

/** Serves Google Places photos to customer sites without exposing the API key. */
export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name") ?? "";
  const width = Number(request.nextUrl.searchParams.get("w") ?? 1200);
  const upstream = await fetchPlacePhoto(name, width);
  if (!upstream?.body) return new Response("Photo not found", { status: 404 });

  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      // Cache at the edge for a day; photos rarely change.
      "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
