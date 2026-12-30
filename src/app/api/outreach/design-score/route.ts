import { NextResponse } from "next/server";
import { z } from "zod";
import { gradeDesign } from "@/lib/design-score";
import { hasClaude } from "@/lib/config";
import { outreachAuthorized } from "@/lib/outreach-auth";

/**
 * For the lead engine: grade how a website looks, from a desktop and a phone screenshot of its
 * home page. Returns the design grade, or { design: null, reason } when it couldn't be graded.
 *
 *   POST /api/outreach/design-score   Authorization: Bearer <OUTREACH_API_KEY>
 *   { "url": "https://…", "desktop": { "data": "<base64>", "mediaType": "image/jpeg" }, "phone": { … } }
 */
export const maxDuration = 60;

const Shot = z.object({
  data: z.string().min(100).max(3_000_000).regex(/^[A-Za-z0-9+/=]+$/),
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});
const Body = z.object({ url: z.string().url().max(500), desktop: Shot, phone: Shot });

export async function POST(req: Request) {
  if (!outreachAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasClaude()) return NextResponse.json({ error: "design scoring isn't set up (no ANTHROPIC_API_KEY)" }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "bad request" }, { status: 400 });
  const design = await gradeDesign(parsed.data);
  return NextResponse.json(design ? { design } : { design: null, reason: "no readable page, or the grade failed" });
}
