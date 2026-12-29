import type { Metadata } from "next";
import { Suspense } from "react";
import { getDraft } from "@/lib/page-sections";
import { getSession } from "@/lib/session";
import { getSiteForDashboard } from "@/lib/sites";
import { SiteTemplate } from "@/templates";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/**
 * The dashboard's live preview: the owner's own site with their unsaved edits on top. Only the
 * signed-in owner sees it, and it never changes the real site. `?v=0` shows the saved site.
 */
async function Preview({ searchParams }: PageProps<"/edit-preview">) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  if (!session) return <p className="p-8 text-lg">Sign in to your dashboard to see the preview.</p>;
  const site = await getSiteForDashboard(session.siteId);
  if (!site) return <p className="p-8 text-lg">We couldn&apos;t find your site.</p>;
  const useDraft = typeof sp.v === "string" && sp.v !== "0";
  const draft = useDraft ? await getDraft(site.id) : null;
  return <SiteTemplate site={draft ? { ...site, content: { ...site.content, ...draft, servicePages: { ...site.content.servicePages, ...draft.servicePages } } } : site} />;
}

export default function Page(props: PageProps<"/edit-preview">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-white" />}>
      <Preview {...props} />
    </Suspense>
  );
}
