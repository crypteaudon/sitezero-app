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
import { cleanBusinessName } from "@/lib/business-name";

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
    afterPreviewBuilt({ slug, business: business.name, email });
    return { ok: true, data: { slug, url: previewUrl(slug) } };
  } catch (err) {
    console.error("createPreview:", err);
    return { ok: false, error: "Something went wrong building your site. Try again in a minute." };
  }
}

/** Emails the owner their link and tells the team, after the response so the visitor doesn't wait. */
function afterPreviewBuilt(o: { slug: string; business: string; email: string; note?: string }) {
  after(async () => {
    const sent = await sendEmail(previewBuiltEmail({ to: o.email, business: o.business, previewUrl: previewUrl(o.slug), claimUrl: claimUrl(o.slug) }));
    if (!sent) console.error("preview email not sent for", o.slug);
    const site = await getSiteBySlug(o.slug).catch(() => null);
    await notifyTeam({
      kind: "info",
      title: `New preview: ${o.business}`,
      lines: [
        `${o.business} built a preview on mysitezero.com.`,
        ...(o.note ? [o.note] : []),
        `Email: ${o.email}`,
        `Preview: ${previewUrl(o.slug)}`,
        sent ? "We emailed them the link." : "The preview email failed to send.",
      ],
      site: site ? { id: site.id, slug: o.slug } : null,
    }).catch((err) => console.error("notifyTeam:", err));
  });
}

const ManualInput = z.object({
  name: z.string().trim().min(2, "Enter your business name.").max(80),
  industry: z.enum(INDUSTRIES, { message: "Choose the closest match for your business." }),
  city: z.string().trim().min(2, "Enter the city you work in.").max(60),
  region: z.string().trim().min(2, "Enter your state.").max(30),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((v) => !v || v.replace(/\D/g, "").length >= 10, "Enter a 10-digit phone number, or leave it blank.")
    .optional(),
  website: z.string().trim().max(200).optional(),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  company: z.string().max(200).optional(),
  startedAt: z.number().optional(),
});

/** Builds a preview for a business that isn't on Google (or that the owner couldn't find there). */
export async function createManualPreview(input: unknown): Promise<Result<{ slug: string; url: string }>> {
  const parsed = ManualInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const d = parsed.data;
  const spam = await checkSpam({ form: "builder", honeypot: d.company, startedAt: d.startedAt, plain: [d.name, d.city] });
  if (!spam.ok) return { ok: false, error: spam.userMessage ?? "We couldn't build that site. Try again in a minute." };

  try {
    const digits = (d.phone ?? "").replace(/\D/g, "").slice(-10);
    const phone = digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : undefined;
    let website: string | undefined;
    if (d.website) {
      try {
        const u = new URL(/^https?:\/\//i.test(d.website) ? d.website : `https://${d.website}`);
        if (u.hostname.includes(".")) website = u.toString();
      } catch {
        website = undefined;
      }
    }
    const business = {
      name: cleanBusinessName(d.name),
      city: d.city,
      region: d.region.length === 2 ? d.region.toUpperCase() : d.region,
      phone,
      website,
      reviews: [],
    };
    const found = website ? await withDeadline(researchBusiness({ website, business, industry: d.industry, key: `manual:${business.name}:${business.city}` }), 40_000) : null;
    const content: SiteContent | undefined = found ? researchedContent(found, business.city) : undefined;
    const withLogo = found?.logo ? { ...business, logo: found.logo } : business;

    const slug = await createPreviewSite({ placeId: null, industry: d.industry, business: withLogo, content, ownerEmail: d.email, source: "inbound" });
    await recordLead({ email: d.email, slug, placeId: null });
    after(() => fillServicePages(slug).catch((err) => console.error("service pages:", err)));
    afterPreviewBuilt({ slug, business: business.name, email: d.email, note: "Entered by hand: not found on Google. They may need help setting up a Google Business Profile." });
    return { ok: true, data: { slug, url: previewUrl(slug) } };
  } catch (err) {
    console.error("createManualPreview:", err);
    return { ok: false, error: "Something went wrong building your site. Try again in a minute." };
  }
}
