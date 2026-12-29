import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/admin";
import { agencyPlans, bookingCalendar, ghl, saasSubscription, syncLocationDetails, upcomingAppointments } from "@/lib/ghl-api";
import { siteUrl } from "@/lib/urls";
import { siteSubscription } from "@/lib/billing";
import { getSiteBySlug } from "@/lib/sites";

/** Admin-only: what GoHighLevel and Stripe say about one site's account (for support and testing). */
export async function GET(request: NextRequest) {
  if (!(await getAdmin())) return NextResponse.json({ error: "admins only" }, { status: 401 });
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  const site = await getSiteBySlug(slug);
  if (!site?.ghlLocationId) return NextResponse.json({ error: "site or account not found" }, { status: 404 });
  // ?fill=1 fills the account's business details from the site (same as at go-live).
  const fill = request.nextUrl.searchParams.get("fill") === "1" ? await syncLocationDetails(site, siteUrl(site)) : null;
  const location = await ghl<{ location?: Record<string, unknown> }>({ kind: "agency" }, `/locations/${site.ghlLocationId}`);
  const loc = location.data?.location;
  const [saas, plans, appts, sub] = await Promise.all([
    saasSubscription(site.ghlLocationId),
    agencyPlans(),
    upcomingAppointments(site.ghlLocationId, 30),
    siteSubscription(site.slug).catch(() => null),
  ]);
  return NextResponse.json({
    site: { slug: site.slug, plan: site.plan, location: site.ghlLocationId },
    stripe: sub ? { id: sub.id, status: sub.status, price: sub.items.data[0]?.price?.id, interval: sub.items.data[0]?.price?.recurring?.interval } : null,
    fill,
    location: loc ? { name: loc.name, phone: loc.phone, address: loc.address, city: loc.city, state: loc.state, postalCode: loc.postalCode, timezone: loc.timezone, website: loc.website } : location,
    saas,
    plans: request.nextUrl.searchParams.get("plans") === "1" ? plans : undefined,
    appointments: appts,
    booking: await bookingCalendar(site.ghlLocationId),
    calendars: request.nextUrl.searchParams.get("cals") === "1" ? (await ghl({ kind: "location", locationId: site.ghlLocationId }, `/calendars/?locationId=${site.ghlLocationId}`, { version: "2021-04-15" })).data : undefined,
  });
}
