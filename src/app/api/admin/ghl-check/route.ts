import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/admin";
import { agencyPlans, saasSubscription, upcomingAppointments } from "@/lib/ghl-api";
import { siteSubscription } from "@/lib/billing";
import { getSiteBySlug } from "@/lib/sites";

/** Admin-only: what GoHighLevel and Stripe say about one site's account (for support and testing). */
export async function GET(request: NextRequest) {
  if (!(await getAdmin())) return NextResponse.json({ error: "admins only" }, { status: 401 });
  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  const site = await getSiteBySlug(slug);
  if (!site?.ghlLocationId) return NextResponse.json({ error: "site or account not found" }, { status: 404 });
  const [saas, plans, appts, sub] = await Promise.all([
    saasSubscription(site.ghlLocationId),
    agencyPlans(),
    upcomingAppointments(site.ghlLocationId, 30),
    siteSubscription(site.slug).catch(() => null),
  ]);
  return NextResponse.json({
    site: { slug: site.slug, plan: site.plan, location: site.ghlLocationId },
    stripe: sub ? { id: sub.id, status: sub.status, price: sub.items.data[0]?.price?.id, interval: sub.items.data[0]?.price?.recurring?.interval } : null,
    saas,
    plans,
    appointments: appts,
  });
}
