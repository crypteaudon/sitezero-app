import type { Metadata } from "next";
import { Suspense } from "react";
import { getDraft } from "@/lib/page-sections";
import { getSession } from "@/lib/session";
import { getSiteForDashboard } from "@/lib/sites";
import { ServicePageView } from "@/templates/ServicePage";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** Live preview of one service page with the owner's unsaved edits (see /edit-preview). */
async function Preview({ params, searchParams }: PageProps<"/edit-preview/services/[service]">) {
  const [session, { service }, sp] = await Promise.all([getSession(), params, searchParams]);
  if (!session) return <p className="p-8 text-lg">Sign in to your dashboard to see the preview.</p>;
  const site = await getSiteForDashboard(session.siteId);
  if (!site) return <p className="p-8 text-lg">We couldn&apos;t find your site.</p>;
  const draft = typeof sp.v === "string" && sp.v !== "0" ? await getDraft(site.id) : null;
  const merged = draft
    ? { ...site, content: { ...site.content, ...draft, servicePages: { ...site.content.servicePages, ...draft.servicePages } } }
    : site;
  return <ServicePageView site={merged} slug={service} />;
}

export default function Page(props: PageProps<"/edit-preview/services/[service]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <Preview {...props} />
    </Suspense>
  );
}
