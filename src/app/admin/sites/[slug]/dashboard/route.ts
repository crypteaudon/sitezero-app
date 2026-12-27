import { NextResponse, type NextRequest } from "next/server";
import { getAdmin, logEvent } from "@/lib/admin";
import { getSiteBySlug } from "@/lib/sites";
import { startSession } from "@/lib/session";

/** Opens the owner's dashboard as them (support). Logged. */
export async function GET(request: NextRequest, ctx: RouteContext<"/admin/sites/[slug]/dashboard">) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.redirect(new URL("/admin/login", request.url), 303);
  const { slug } = await ctx.params;
  const site = await getSiteBySlug(slug);
  if (!site || site.source === "demo") return NextResponse.redirect(new URL("/admin/sites", request.url), 303);
  await startSession(site, "owner");
  await logEvent({ site, kind: "impersonate", summary: "Opened the owner's dashboard", actor: admin });
  const res = NextResponse.redirect(new URL("/dashboard", request.url), 303);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
