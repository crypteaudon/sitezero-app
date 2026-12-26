import { NextResponse, type NextRequest } from "next/server";
import { decryptGhlUser } from "@/lib/ghl-sso";
import { startSession } from "@/lib/session";
import { findSiteByGhlLocation } from "@/lib/sites";

/**
 * GoHighLevel hand-off: the /ghl bridge page (running inside the SiteZero app) posts the
 * encrypted user details here. We decrypt them with the Marketplace app's Shared Secret, find
 * the site that belongs to the user's sub-account, and start a dashboard session.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { payload?: unknown } | null;
  const user = typeof body?.payload === "string" ? decryptGhlUser(body.payload) : null;
  if (!user) return NextResponse.json({ error: "not-signed-in" }, { status: 401 });
  if (!user.activeLocation) return NextResponse.json({ error: "no-account" }, { status: 403 });

  const site = await findSiteByGhlLocation(user.activeLocation);
  if (!site) return NextResponse.json({ error: "no-site" }, { status: 404 });

  await startSession(site, "ghl");
  return NextResponse.json({ ok: true });
}
