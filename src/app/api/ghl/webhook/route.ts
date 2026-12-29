import { after, NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { verifyGhlWebhook } from "@/lib/ghl-webhook";
import { sendSms } from "@/lib/ghl-oauth";
import { syncLocationDetails } from "@/lib/ghl-api";
import { MAX_IMAGE_BYTES, MAX_OWNER_PHOTOS, storeOwnerImage } from "@/lib/owner-images";
import { toE164 } from "@/lib/phone";
import { notifyTeam } from "@/lib/admin";
import { liveEmail, sendEmail } from "@/lib/email";
import { stopOutreach } from "@/lib/outreach";
import { TEXTING_PLANS } from "@/lib/plans";
import { startTextingOnboarding } from "@/lib/texting";
import { APP_ORIGIN, siteUrl } from "@/lib/urls";
import { activateClaim, ensureManageToken, findOpenClaimByEmail, findSiteByGhlLocation, getSiteBySlug, getSiteForDashboard, siteTag, updateSite } from "@/lib/sites";
import { syncClaimDiscount } from "@/lib/discounts";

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
  contactId?: string;
  attachments?: unknown[];
}

/** LocationCreate / LocationUpdate: a new or changed GoHighLevel account (sub-account). */
interface LocationEvent {
  type?: string;
  id?: string;
  locationId?: string;
  name?: string;
  email?: string;
}

/**
 * A SaaS checkout created this account: find the claim made with the same email, link the
 * account to that site and put the site live.
 */
async function goLive(event: LocationEvent): Promise<Response> {
  const locationId = event.id ?? event.locationId;
  const email = event.email?.trim().toLowerCase();
  if (!locationId || !email) return NextResponse.json({ ok: true, ignored: true });
  if (await findSiteByGhlLocation(locationId)) return NextResponse.json({ ok: true, already: true });

  const claim = await findOpenClaimByEmail(email);
  if (!claim) {
    // Not a claim we know (e.g. bought from the pricing page): flag it for a person to link.
    await notifyTeam({
      kind: "link_account",
      title: `New account to link: ${event.name ?? email}`,
      lines: [`GoHighLevel account: ${locationId}`, `Email: ${email}`, `Name: ${event.name ?? "no name"}`, "No claim matched this email, so no site went live. Open the site in the admin panel and use Link account."],
    });
    return NextResponse.json({ ok: true, matched: false });
  }

  const slug = await activateClaim(claim, locationId);
  if (!slug) return NextResponse.json({ ok: true, matched: false });
  // They bought: stop any preview emails still to come.
  await stopOutreach(slug, "claimed");
  // Record the discount code (if any) and what they paid.
  await syncClaimDiscount({ claimId: claim.id });

  // Tell the owner they're live, with their private dashboard link.
  const site = await getSiteBySlug(slug);
  if (site) {
    // Name the account after the business and fill in its phone, address and time zone.
    const details = await syncLocationDetails({ ...site, ghlLocationId: locationId }, siteUrl(site));
    if (!details.ok) console.error("account details:", details.status, details.error);
    const token = await ensureManageToken(slug);
    await sendEmail(
      liveEmail({
        to: claim.email,
        business: site.business.name,
        siteUrl: siteUrl(site),
        manageUrl: token ? `${APP_ORIGIN}/manage/${slug}?t=${encodeURIComponent(token)}` : null,
        plan: site.plan ?? claim.plan,
      }),
    );
    // Plans that text need the business registered with carriers first (A2P 10DLC).
    const fresh = await getSiteForDashboard(site.id);
    if (fresh && fresh.plan && TEXTING_PLANS.includes(fresh.plan)) await startTextingOnboarding(fresh).catch((e) => console.error("texting onboarding:", e));
  }

  if (claim.doneForYou && !claim.outbound) {
    const msg = `${slug} went live on the ${claim.plan} plan and chose the done-for-you setup. Start the setup work. If the setup fee isn't on their first Stripe payment (it is when they paid on our checkout form), send the Done-for-you setup invoice.`;
    await notifyTeam({ kind: "setup_dfy", site, title: `Done-for-you setup to start: ${site?.business.name ?? slug}`, lines: [msg] });
  }
  return NextResponse.json({ ok: true, matched: true, slug });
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

  let event: InboundMessage & LocationEvent;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  if (event.type === "LocationCreate" || event.type === "LocationUpdate") return goLive(event);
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
  const full = photos.length >= MAX_OWNER_PHOTOS;
  // Let the owner know it worked (needs the app's agency connection; skipped until then).
  const reply = added
    ? "Got it — photos added to your site"
    : full
      ? `Your site already has ${MAX_OWNER_PHOTOS} photos, the most it can show. Remove some in your dashboard to add new ones.`
      : null;
  const { locationId, contactId } = event;
  if (reply && contactId) after(() => sendSms(locationId, contactId, reply).catch((e) => console.error("photo reply:", e)));
  return NextResponse.json({ ok: true, added, full });
}
