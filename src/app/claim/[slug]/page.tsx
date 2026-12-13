import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEMO_SITES } from "@/lib/demo-data";
import { checkClaimToken, getSiteBySlug } from "@/lib/sites";
import { previewPath } from "@/lib/urls";
import { Wordmark } from "../../Wordmark";
import { ClaimForm } from "./ClaimForm";
import { brand } from "../../brand-font";

export const metadata: Metadata = {
  title: "Claim your site | SiteZero",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return [{ slug: DEMO_SITES[0].slug }];
}

async function Claim({ params, searchParams }: PageProps<"/claim/[slug]">) {
  const { slug } = await params;
  const t = (await searchParams).t;
  const token = typeof t === "string" ? t : undefined;

  const site = await getSiteBySlug(slug);
  if (!site || site.source === "demo") notFound();
  if (site.status === "active") {
    return <p className="text-lg">{site.business.name}&apos;s site is already live.</p>;
  }
  const setupWaived = await checkClaimToken(slug, token);

  return (
    <>
      <h1 className="text-4xl font-extrabold leading-tight md:text-5xl" style={{ fontStretch: "112%" }}>
        Claim {site.business.name}&apos;s website
      </h1>
      <p className="mt-3 text-lg text-muted">
        Pick a plan and your site goes live.{" "}
        <Link href={previewPath(slug)} className="font-semibold text-electric underline underline-offset-4">
          See your site again
        </Link>
      </p>
      <div className="mt-10">
        <ClaimForm slug={slug} token={token} setupWaived={setupWaived} />
      </div>
    </>
  );
}

export default function ClaimPage(props: PageProps<"/claim/[slug]">) {
  return (
    <div className={`${brand.variable} min-h-dvh bg-surface font-brand text-navy`}>
      <header className="mx-auto max-w-6xl px-5 py-6">
        <Link href="/" aria-label="SiteZero home">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-24 pt-6">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>
          <Claim {...props} />
        </Suspense>
      </main>
    </div>
  );
}
