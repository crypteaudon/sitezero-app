"use server";

import { z } from "zod";
import { getPlaceDetails, searchPlaces, type PlaceSummary } from "@/lib/places";
import { createPreviewSite, recordLead } from "@/lib/sites";
import { INDUSTRIES } from "@/lib/types";
import { previewUrl } from "@/lib/urls";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export async function searchBusinesses(query: string): Promise<Result<PlaceSummary[]>> {
  const q = String(query ?? "").trim().slice(0, 120);
  if (q.length < 3) return { ok: false, error: "Type at least 3 letters of your business name." };
  try {
    return { ok: true, data: await searchPlaces(q) };
  } catch (err) {
    console.error("searchBusinesses:", err);
    return { ok: false, error: "We couldn't search Google right now. Try again in a minute." };
  }
}

const CreateInput = z.object({
  placeId: z.string().min(3).max(300),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  industry: z.enum(INDUSTRIES, { message: "Choose the closest match for your business." }),
  // Honeypot: real people never see or fill this field.
  company: z.string().max(0).optional().or(z.literal("")),
});

export async function createPreview(input: unknown): Promise<Result<{ slug: string; url: string }>> {
  const parsed = CreateInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const { placeId, email, industry } = parsed.data;

  try {
    const place = await getPlaceDetails(placeId);
    if (!place) return { ok: false, error: "We couldn't load that business from Google. Search again and pick it from the list." };

    const isDemo = placeId.startsWith("demo:");
    const slug = await createPreviewSite({
      placeId: isDemo ? null : place.placeId,
      industry,
      // Demo businesses carry sample reviews; never copy those onto a non-sample site.
      business: isDemo ? { ...place.business, reviews: [] } : place.business,
      ownerEmail: email,
      source: "inbound",
    });
    await recordLead({ email, slug, placeId: place.placeId });
    // TODO(nurture): send the "your preview is ready" email here once the email provider is chosen.
    return { ok: true, data: { slug, url: previewUrl(slug) } };
  } catch (err) {
    console.error("createPreview:", err);
    return { ok: false, error: "Something went wrong building your site. Try again in a minute." };
  }
}
