import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DEMO_SITES } from "@/lib/demo-data";
import { hasServicePages, isIndexable } from "@/lib/features";
import { resolveSite } from "@/lib/sites";
import { APP_ORIGIN } from "@/lib/urls";
import { buildModel } from "@/templates/shared/model";
import { ExpiredNotice, isExpired } from "@/templates/shared/SiteChrome";
import { ServicePageView } from "@/templates/ServicePage";

// One page per service, on plans that include service pages (and on previews). The body is
// written for the business when the preview is made; until then the page shows the short
// description and stays out of search results so thin pages are never indexed.

export function generateStaticParams() {
  const demo = DEMO_SITES[0];
  return [{ site: demo.slug, service: buildModel(demo).services[0].slug }];
}

async function load(params: PageProps<"/s/[site]/services/[service]">["params"]) {
  const { site: key, service } = await params;
  const site = await resolveSite(key);
  if (!site || site.status === "cancelled" || !hasServicePages(site)) return null;
  const m = buildModel(site);
  const s = m.services.find((x) => x.slug === service);
  return s ? { site, m, s, body: site.content.servicePages?.[s.slug] } : null;
}

export async function generateMetadata({ params }: PageProps<"/s/[site]/services/[service]">): Promise<Metadata> {
  const found = await load(params);
  if (!found) return { title: "Page not found" };
  const { site, m, s, body } = found;
  const title = `${s.title}${m.city ? ` in ${m.city}${m.region ? `, ${m.region}` : ""}` : ""} | ${m.name}`;
  const description = (body?.intro ?? s.description).slice(0, 155);
  const image = m.hero.src.startsWith("http") ? m.hero.src : `${APP_ORIGIN}${m.hero.src}`;
  return {
    title,
    description,
    alternates: { canonical: s.href },
    openGraph: { type: "website", url: s.href, siteName: m.name, title, description, images: [{ url: image, alt: m.hero.alt }] },
    // The business's own icon, not SiteZero's.
    icons: { icon: `${APP_ORIGIN}/api/site-icon/${encodeURIComponent(site.slug)}`, apple: `${APP_ORIGIN}/api/site-icon/${encodeURIComponent(site.slug)}` },
    robots: isIndexable(site) && body ? undefined : { index: false, follow: true },
  };
}

async function ServicePage({ params }: { params: PageProps<"/s/[site]/services/[service]">["params"] }) {
  const found = await load(params);
  if (!found) notFound();
  const { site, m, s } = found;
  if (site.status === "preview" && site.source !== "demo") {
    await connection();
    if (isExpired(site)) return <ExpiredNotice site={site} name={m.name} />;
  }
  return <ServicePageView site={site} slug={s.slug} />;
}

export default function Page(props: PageProps<"/s/[site]/services/[service]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <ServicePage params={props.params} />
    </Suspense>
  );
}
