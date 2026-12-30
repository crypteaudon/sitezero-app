import { after, NextResponse } from "next/server";
import { z } from "zod";
import { queueOutreach } from "@/lib/outreach";
import { outreachAuthorized } from "@/lib/outreach-auth";
import { getPlaceDetails } from "@/lib/places";
import { researchBusiness } from "@/lib/research";
import { researchedContent, withDeadline } from "@/lib/research/content";
import { createPreviewSite, fillServicePages, getSiteBySlug } from "@/lib/sites";
import type { SiteContent } from "@/lib/types";
import { previewUrl } from "@/lib/urls";

/**
 * For the lead engine (GitHub Actions): build an outbound preview for a Google place and queue
 * the owner in the Instantly campaign.
 *
 *   POST /api/outreach/leads
 *   Authorization: Bearer <OUTREACH_API_KEY>
 *   { "placeId": "...", "email": "owner@biz.com", "firstName": "Sam",
 *     "queue": true,                  // false = build the preview only
 *     "testEmail": "you@example.com", // send the sequence to this address instead (real lead untouched)
 *     "audit": { ... }                // the engine's report on their current website: makes this a
 *                                     // "rebuild" lead (own campaign, report page at /report/[slug])
 *     "design": { ... }               // design grade of their current website (same shape), shown separately
 *   }
 */
export const maxDuration = 60;

const Report = z.object({
  url: z.string().url().max(500),
  score: z.number().int().min(0).max(100),
  label: z.enum(["Strong", "Fair", "Needs work"]),
  checkedAt: z.string().max(40),
  checks: z
    .array(
      z.object({
        id: z.string().max(60),
        title: z.string().max(120),
        weight: z.number().min(0).max(100),
        score: z.number().min(0).max(100),
        status: z.enum(["pass", "partial", "fail"]),
        finding: z.string().max(600),
        recommendation: z.string().max(600),
      }),
    )
    .max(40),
});

const Body = z.object({
  placeId: z.string().min(3).max(300),
  email: z.string().trim().toLowerCase().email().max(200),
  firstName: z.string().trim().max(60).optional().nullable(),
  queue: z.boolean().optional(),
  testEmail: z.string().trim().toLowerCase().email().max(200).optional(),
  audit: Report.optional(),
  /** Design grade of their current website (separate score on the report page). */
  design: Report.optional(),
});

export async function POST(req: Request) {
  if (!outreachAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "bad request" }, { status: 400 });
  const { placeId, email, firstName, queue = true, testEmail, audit, design } = parsed.data;

  const place = await getPlaceDetails(placeId);
  if (!place) return NextResponse.json({ error: "place not found" }, { status: 404 });
  if (!place.industry) return NextResponse.json({ error: "not a trade SiteZero builds for", category: place.business.category ?? null }, { status: 422 });

  const business = { ...place.business, website: place.website };
  const found = place.website
    ? await withDeadline(researchBusiness({ website: place.website, business, industry: place.industry, key: place.placeId }), 35_000)
    : null;
  const researched: SiteContent | undefined = found ? researchedContent(found, business.city) : undefined;
  const content: SiteContent | undefined = audit || design ? { ...researched, ...(audit ? { audit } : {}), ...(design ? { design } : {}) } : researched;
  if (found?.logo) business.logo = found.logo;

  const slug = await createPreviewSite({ placeId: place.placeId, industry: place.industry, business, content, ownerEmail: email, source: "outbound" });
  after(() => fillServicePages(slug).catch((err) => console.error("service pages:", err)));

  const site = await getSiteBySlug(slug);
  if (!site) return NextResponse.json({ error: "preview not saved" }, { status: 500 });
  if (site.status !== "preview") return NextResponse.json({ slug, previewUrl: previewUrl(slug), queued: false, reason: "site is already live" });
  if (!queue) return NextResponse.json({ slug, previewUrl: previewUrl(slug), queued: false, reason: "queue=false" });

  const result = testEmail
    ? await queueOutreach(site, { email: testEmail, firstName }, { test: true })
    : await queueOutreach(site, { email, firstName });
  return NextResponse.json({ slug, previewUrl: previewUrl(slug), ...result, test: Boolean(testEmail) });
}
