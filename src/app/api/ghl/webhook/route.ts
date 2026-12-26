import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { verifyGhlWebhook } from "@/lib/ghl-webhook";
import { MAX_IMAGE_BYTES, MAX_OWNER_PHOTOS, storeOwnerImage } from "@/lib/owner-images";
import { toE164 } from "@/lib/phone";
import { findSiteByGhlLocation, siteTag, updateSite } from "@/lib/sites";

/**
 * GoHighLevel Marketplace webhooks. Today: an owner texts photos to their SiteZero number and
 * they're added to the website. Only texts from the mobile numbers the owner listed on the
 * dashboard's Content page are used; everything else is ignored.
 */
interface InboundMessage {
  type?: string;
  locationId?: string;
  direction?: string;
  from?: string;
  attachments?: unknown[];
}

const MAX_PER_TEXT = 6;

async function download(url: string): Promise<{ bytes: Uint8Array; type: string | null } | null> {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const res = await fetch(u, { signal: AbortSignal.timeout(10000), cache: "no-store", redirect: "follow" });
    if (!res.ok) return null;
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > MAX_IMAGE_BYTES) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    return { bytes, type: res.headers.get("content-type")?.split(";")[0].trim() ?? null };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const ok = await verifyGhlWebhook(raw, request.headers.get("x-ghl-signature"), request.headers.get("x-ghl-signature-kid"));
  if (!ok) return NextResponse.json({ error: "bad signature" }, { status: 401 });

  let event: InboundMessage;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  // Acknowledge everything we don't act on, so GoHighLevel doesn't retry.
  if (event.type !== "InboundMessage" || event.direction !== "inbound" || !event.locationId || !event.attachments?.length) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const site = await findSiteByGhlLocation(event.locationId);
  const from = event.from ? toE164(event.from) : null;
  if (!site || !from || !(site.content.photoPhones ?? []).includes(from)) return NextResponse.json({ ok: true, ignored: true });

  const photos = [...(site.content.photos ?? [])];
  const urls = event.attachments.filter((a): a is string => typeof a === "string").slice(0, MAX_PER_TEXT);
  let added = 0;
  for (const url of urls) {
    if (photos.length >= MAX_OWNER_PHOTOS) break;
    const file = await download(url);
    if (!file) continue;
    const stored = await storeOwnerImage(site.id, file.bytes, file.type, "photo");
    if (!stored || stored === "bad") continue;
    photos.unshift(stored); // newest first
    added++;
  }
  if (added) {
    const saved = await updateSite(site.id, { content: { photos } });
    if (saved) {
      revalidateTag(siteTag(saved.slug), { expire: 0 });
      if (saved.customDomain) revalidateTag(`domain:${saved.customDomain}`, { expire: 0 });
    }
  }
  return NextResponse.json({ ok: true, added, full: photos.length >= MAX_OWNER_PHOTOS });
}
