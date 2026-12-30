import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { outreachAuthorized } from "@/lib/outreach-auth";
import { photosShowTheWork } from "@/lib/photo-check";
import { getSiteForDashboard, siteTag, db, updateSite } from "@/lib/sites";
import { TRADE_STYLES } from "@/templates/styles/trades";

/**
 * For recording demos (and sales calls): set a preview's design, and switch it to stock photos
 * when its Google photos don't show the work. Previews only; live sites are left alone.
 *
 *   POST /api/outreach/demo-setup   Authorization: Bearer <OUTREACH_API_KEY>
 *   { "slug": "...", "layout": "photo" | "split" | "editorial" | "craft" | "estate" | "planner" | "bespoke", "checkPhotos": true }
 */
export const maxDuration = 60;

const Body = z.object({
  slug: z.string().min(2).max(120),
  layout: z.enum(["bespoke", "split", "photo", "editorial", "craft", "estate", "planner"]).optional(),
  checkPhotos: z.boolean().optional(),
});

export async function POST(req: Request) {
  if (!outreachAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "bad request" }, { status: 400 });
  const { slug, layout, checkPhotos } = parsed.data;
  const { data: row } = await db().from("sites").select("id").eq("slug", slug).maybeSingle();
  const site = row ? await getSiteForDashboard(row.id) : null;
  if (!site) return NextResponse.json({ error: "site not found" }, { status: 404 });
  if (site.status !== "preview") return NextResponse.json({ error: "only previews can be changed here" }, { status: 409 });

  const patch: { style?: number; useStockPhotos?: boolean } = {};
  let photoNote: string | null = null;
  if (layout) {
    const styles = TRADE_STYLES[site.industry].styles;
    const i = styles.findIndex((s) => s.layout === layout);
    if (i >= 0) patch.style = i;
  }
  if (checkPhotos) {
    const own = site.business.photos ?? [];
    if (own.length === 0) photoNote = "no Google photos: stock photos already used";
    else {
      const check = await photosShowTheWork(own, site.industry, site.business.name);
      if (check) {
        patch.useStockPhotos = !check.related;
        photoNote = check.reason;
      } else photoNote = "photo check failed: left as is";
    }
  }
  if (Object.keys(patch).length) {
    await updateSite(site.id, { content: patch });
    revalidateTag(siteTag(site.slug), { expire: 0 });
  }
  return NextResponse.json({ slug, style: patch.style ?? site.content.style ?? null, stockPhotos: patch.useStockPhotos ?? null, photoNote });
}
