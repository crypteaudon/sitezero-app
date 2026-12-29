import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/admin";
import { BASE_DEMOS } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { writeServicePages } from "@/lib/research/service-pages";
import { db } from "@/lib/sites";

// One-time tool: writes full service pages for one trade's sample site and stores them for copying
// into the demo data. Admins only. Removed once the demo pages are saved in code.
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Sign in to the admin panel first." }, { status: 401 });
  const trade = req.nextUrl.searchParams.get("trade");
  const site = BASE_DEMOS.find((s) => s.industry === trade);
  if (!site) return NextResponse.json({ error: "Unknown trade", trades: BASE_DEMOS.map((s) => s.industry) }, { status: 400 });
  const services = site.content.services?.length ? site.content.services : INDUSTRY_PROFILES[site.industry].defaultServices;
  const pages = await writeServicePages(site, services);
  if (!pages) return NextResponse.json({ error: "The writer returned nothing. Try again." }, { status: 502 });
  const { error } = await db().from("demo_service_pages").upsert({ industry: site.industry, pages, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, trade: site.industry, pages: Object.keys(pages) });
}
