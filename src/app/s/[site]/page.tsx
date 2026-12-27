import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DEMO_SITES } from "@/lib/demo-data";
import { isIndexable } from "@/lib/features";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { resolveSite } from "@/lib/sites";
import { APP_ORIGIN } from "@/lib/urls";
import { SiteTemplate } from "@/templates";
import { buildModel } from "@/templates/shared/model";
import { ExpiredNotice, isExpired } from "@/templates/shared/SiteChrome";

// Every customer site renders here. The proxy rewrites:
//   <slug>.<preview domain>/  -> /s/<slug>
//   <custom domain>/          -> /s/@<domain>
// and the path form /s/<slug> works on the app domain too.

export function generateStaticParams() {
  return DEMO_SITES.map((s) => ({ site: s.slug }));
}


export async function generateMetadata({ params }: PageProps<"/s/[site]">): Promise<Metadata> {
  const site = await resolveSite((await params).site);
  if (!site) return { title: "Site not found" };
  const b = site.business;
  const label = INDUSTRY_PROFILES[site.industry].label;
  const m = buildModel(site);
  const title = `${b.name}${b.city ? ` | ${label} in ${b.city}${b.region ? `, ${b.region}` : ""}` : ` | ${label}`}`;
  const description =
    (m.subheadline ? `${m.subheadline} ` : `${b.name}: ${label.toLowerCase()}${b.city ? ` in ${b.city}` : ""}. `) + (b.phone ? `Call ${b.phone}.` : "");
  const image = m.hero.src.startsWith("http") ? m.hero.src : `${APP_ORIGIN}${m.hero.src}`;
  return {
    title,
    description: description.trim(),
    alternates: { canonical: m.url },
    openGraph: { type: "website", url: m.url, siteName: b.name, title, description: description.trim(), images: [{ url: image, alt: m.hero.alt }] },
    twitter: { card: "summary_large_image", title, description: description.trim(), images: [image] },
    // Previews and samples stay out of search results until the owner claims the site.
    // The business's own icon, not SiteZero's.
    icons: { icon: `${APP_ORIGIN}/api/site-icon/${encodeURIComponent(site.slug)}`, apple: `${APP_ORIGIN}/api/site-icon/${encodeURIComponent(site.slug)}` },
    robots: isIndexable(site) ? undefined : { index: false, follow: false },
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

  return <SiteTemplate site={site} />;
}

export default function Page(props: PageProps<"/s/[site]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <SiteRoute params={props.params} />
    </Suspense>
  );
}
