import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSiteBySlug } from "@/lib/sites";
import { after } from "next/server";
import { syncClaimDiscount } from "@/lib/discounts";
import { checkoutStatus } from "@/lib/stripe";
import { siteUrl } from "@/lib/urls";
import { brand } from "../../../brand-font";
import { Wordmark } from "../../../Wordmark";
import { GoingLive } from "./GoingLive";

export const metadata: Metadata = {
  title: "Welcome to SiteZero",
  robots: { index: false, follow: false },
};

async function Welcome({ params, searchParams }: PageProps<"/claim/[slug]/welcome">) {
  const { slug } = await params;
  const sid = (await searchParams).session_id;
  const site = await getSiteBySlug(slug);
  if (!site || site.source === "demo") notFound();

  const status = typeof sid === "string" && sid.startsWith("cs_") ? await checkoutStatus(sid) : "unknown";
  const live = site.status === "active";
  if (status === "complete" && typeof sid === "string") after(() => syncClaimDiscount({ sessionId: sid }));

  if (!live && status !== "complete") {
    return (
      <div className="rounded-2xl bg-white p-8 ring-1 ring-line">
        <h1 className="text-2xl font-extrabold">Your payment didn&apos;t go through</h1>
        <p className="mt-2 text-lg text-muted">Nothing was charged. You can try again with the same or a different card.</p>
        <Link
          href={`/claim/${slug}`}
          className="mt-6 inline-flex rounded-full bg-electric px-6 py-3 font-bold text-white hover:brightness-110"
        >
          Back to checkout
        </Link>
      </div>
    );
  }

  return <GoingLive slug={slug} name={site.business.name} initialUrl={live ? siteUrl(site) : null} initialPlan={live ? (site.plan ?? null) : null} sessionId={typeof sid === "string" ? sid : null} />;
}

export default function WelcomePage(props: PageProps<"/claim/[slug]/welcome">) {
  return (
    <div className={`${brand.variable} min-h-dvh bg-surface font-brand text-navy`}>
      <header className="mx-auto max-w-3xl px-5 py-6">
        <Link href="/" aria-label="SiteZero home">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-6">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Welcome {...props} />
        </Suspense>
      </main>
    </div>
  );
}
