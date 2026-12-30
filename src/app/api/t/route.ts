import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { EVENT_KINDS, recordEvent, type EventKind } from "@/lib/site-stats";
import { db } from "@/lib/sites";
import { verifySession } from "@/lib/session";

/**
 * Counts a visit or a click on a customer site (sent by the page with navigator.sendBeacon).
 * Body: { s: site slug, k: kind, p: path, r: referrer }. Always answers 204: nothing to show.
 */
export async function POST(req: Request) {
  const done = new NextResponse(null, { status: 204 });
  try {
    const body = JSON.parse((await req.text()).slice(0, 2000)) as { s?: unknown; k?: unknown; p?: unknown; r?: unknown };
    const slug = typeof body.s === "string" ? body.s.slice(0, 120) : "";
    const kind = EVENT_KINDS.includes(body.k as EventKind) ? (body.k as EventKind) : null;
    if (!slug || !kind) return done;
    const { data: site } = await db().from("sites").select("id,slug").eq("slug", slug).maybeSingle();
    if (!site) return done;
    // The owner looking at their own site doesn't count.
    const session = verifySession((await cookies()).get("sz_session")?.value);
    if (session?.siteId === site.id) return done;
    // Nor does the SiteZero team (signed in to admin).
    if ((await cookies()).get("sz_admin")?.value) return done;
    await recordEvent({
      siteId: site.id as string,
      kind,
      path: typeof body.p === "string" ? body.p : null,
      referrer: typeof body.r === "string" ? body.r.slice(0, 500) : null,
      host: req.headers.get("host") ?? "",
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "",
      ua: req.headers.get("user-agent") ?? "",
    });
  } catch {
    // a bad beacon is ignored
  }
  return done;
}
