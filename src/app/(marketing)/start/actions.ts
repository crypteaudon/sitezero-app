"use server";

import { after } from "next/server";
import { z } from "zod";
import { getVisitorLocation } from "@/lib/geo";
import { cityForZip, getPlaceDetails, searchPlaces, type PlaceSummary } from "@/lib/places";
import { researchBusiness } from "@/lib/research";
import { researchedContent, withDeadline } from "@/lib/research/content";
import { createPreviewSite, fillServicePages, getSiteBySlug, recordLead } from "@/lib/sites";
import { INDUSTRIES, type SiteContent } from "@/lib/types";
import { claimUrl, previewUrl } from "@/lib/urls";
import { previewBuiltEmail, sendEmail } from "@/lib/email";
import { notifyTeam } from "@/lib/admin";
import { checkSpam } from "@/lib/spam";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** The visitor's approximate city, shown as "Searching near ..." in the generator. */
export async function detectLocation(): Promise<{ label: string } | null> {
  const loc = await getVisitorLocation();
  return loc ? { label: [loc.city, loc.region].filter(Boolean).join(", ") } : null;
}

/**
 * Searches Google for the business. `place` is what the visitor typed in "Change location";
 * without it we search near the visitor's approximate location.
 */
export async function searchBusinesses(query: string, place?: string): Promise<Result<PlaceSummary[]>> {
  const q = String(query ?? "").trim().slice(0, 120);
  if (q.length < 3) return { ok: false, error: "Type at least 3 letters of your business name." };
  const where = String(place ?? "").trim().slice(0, 80);
  try {
    if (where) return { ok: true, data: await searchPlaces(`${q} ${where}`) };
    const loc = await getVisitorLocation();
    // With coordinates, bias results to ~50 km around the visitor; otherwise add the city to the text.
    const hasPoint = loc?.lat !== undefined && loc?.lng !== undefined;
    const text = loc && !hasPoint ? `${q} ${loc.city}` : q;
    return { ok: true, data: await searchPlaces(text, hasPoint ? loc! : undefined) };
  } catch (err) {
    console.error("searchBusinesses:", err);
    return { ok: false, error: "We couldn't search Google right now. Try again in a minute." };
  }
}

/** "Smyrna, GA" or a ZIP like "30082" as a city and state. */
async function cityFromArea(area: string): Promise<{ city: string; region?: string } | null> {
  const zip = /^\s*(\d{5})(?:-\d{4})?\s*$/.exec(area)?.[1];
  if (zip) return cityForZip(zip);
  const [city, rest] = area.split(",").map((x) => x.trim());
  if (!city || /\d/.test(city)) return null;
  // "GA" or "GA 30082"
  const region = /^([A-Za-z]{2})\b/.exec(rest ?? "")?.[1]?.toUpperCase();
  return { city, region };
}

/** Resolves to null if the work takes longer than ms; the preview then uses trade defaults. */
const CreateInput = z.object({
  placeId: z.string().min(3).max(300),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  industry: z.enum(INDUSTRIES, { message: "Choose the closest match for your business." }),
  // Where the visitor searched ("Smyrna, GA" or a ZIP). Used as the city for businesses
  // that list only a service area and so have no address on Google.
  area: z.string().max(80).optional(),
  // Honeypot: real people never see or fill this field.
  company: z.string().max(200).optional(),
  // When the form appeared (epoch ms), for the spam timing check.
  startedAt: z.number().optional(),
});

export async function createPreview(input: unknown): Promise<Result<{ slug: string; url: string }>> {
  const parsed = CreateInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const { placeId, email, industry, area } = parsed.data;
  const spam = await checkSpam({ form: "builder", honeypot: parsed.data.company, startedAt: parsed.data.startedAt });
  if (!spam.ok) return { ok: false, error: spam.userMessage ?? "We couldn't build that site. Try again in a minute." };

  try {
    const place = await getPlaceDetails(placeId);
    if (!place) return { ok: false, error: "We couldn't load that business from Google. Search again and pick it from the list." };

    const isDemo = placeId.startsWith("demo:");
    // Demo businesses carry sample reviews; never copy those onto a non-sample site.
    const business = isDemo ? { ...place.business, reviews: [] } : { ...place.business, website: place.website };
    if (!business.city && area) {
      const where = await cityFromArea(area);
      if (where) {
        business.city = where.city;
        business.region ??= where.region;
      }
    }
    const found = !isDemo && place.website ? await withDeadline(researchBusiness({ website: place.website, business, industry, key: place.placeId }), 40_000) : null;
    const content: SiteContent | undefined = found ? researchedContent(found, business.city) : undefined;
    if (found?.logo) business.logo = found.logo;

    const slug = await createPreviewSite({
      placeId: isDemo ? null : place.placeId,
      industry,
      business,
      content,
      ownerEmail: email,
      source: "inbound",
    });
    await recordLead({ email, slug, placeId: place.placeId });
    // Service pages take a while to write, so they're filled in after the visitor sees the preview.
    if (!isDemo) after(() => fillServicePages(slug).catch((err) => console.error("service pages:", err)));
    // Email the owner their link, and tell the team, without making the visitor wait.
    after(async () => {
      const sent = await sendEmail(previewBuiltEmail({ to: email, business: business.name, previewUrl: previewUrl(slug), claimUrl: claimUrl(slug) }));
      if (!sent) console.error("createPreview: preview email not sent for", slug);
      const site = await getSiteBySlug(slug).catch(() => null);
      await notifyTeam({
        kind: "info",
        title: `New preview: ${business.name}`,
        lines: [`${business.name} built a preview on mysitezero.com.`, `Email: ${email}`, `Preview: ${previewUrl(slug)}`, sent ? "We emailed them the link." : "The preview email failed to send."],
        site: site ? { id: site.id, slug } : null,
      }).catch((err) => console.error("notifyTeam:", err));
    });
    return { ok: true, data: { slug, url: previewUrl(slug) } };
  } catch (err) {
    console.error("createPreview:", err);
    return { ok: false, error: "Something went wrong building your site. Try again in a minute." };
  }
}
