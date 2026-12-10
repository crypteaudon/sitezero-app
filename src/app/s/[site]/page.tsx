import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DEMO_SITES } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { getSiteByDomain, getSiteBySlug } from "@/lib/sites";
import type { Site } from "@/lib/types";
import { TEMPLATES } from "@/templates";
import { ExpiredNotice, isExpired } from "@/templates/shared/SiteChrome";

// Every customer site renders here. The proxy rewrites:
//   <slug>.<preview domain>/  -> /s/<slug>
//   <custom domain>/          -> /s/@<domain>
// and the path form /s/<slug> works on the app domain too.

export function generateStaticParams() {
  return DEMO_SITES.map((s) => ({ site: s.slug }));
}

async function resolveSite(key: string): Promise<Site | null> {
  const decoded = decodeURIComponent(key);
  return decoded.startsWith("@") ? getSiteByDomain(decoded.slice(1)) : getSiteBySlug(decoded);
}

export async function generateMetadata({ params }: PageProps<"/s/[site]">): Promise<Metadata> {
  const site = await resolveSite((await params).site);
  if (!site) return { title: "Site not found" };
  const b = site.business;
  const label = INDUSTRY_PROFILES[site.industry].label;
  return {
    title: `${b.name}${b.city ? ` | ${label} in ${b.city}${b.region ? `, ${b.region}` : ""}` : ` | ${label}`}`,
    description: `${b.name} — ${label.toLowerCase()}${b.city ? ` in ${b.city}` : ""}.${b.phone ? ` Call ${b.phone}.` : ""}`,
    // Previews and samples stay out of search results until the owner claims the site.
    robots: site.status === "active" ? undefined : { index: false, follow: false },
  };
}

async function SiteRoute({ params }: { params: PageProps<"/s/[site]">["params"] }) {
  const site = await resolveSite((await params).site);
  if (!site || site.status === "cancelled") notFound();

  if (site.status === "preview" && site.source !== "demo") {
    // Expiry depends on the current time, so unclaimed previews render per request.
    await connection();
    if (isExpired(site)) return <ExpiredNotice site={site} name={site.business.name} />;
  }

  const Template = TEMPLATES[site.industry];
  return <Template site={site} />;
}

export default function Page(props: PageProps<"/s/[site]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <SiteRoute params={props.params} />
    </Suspense>
  );
}
