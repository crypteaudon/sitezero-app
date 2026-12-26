import type { Metadata } from "next";
import { Suspense } from "react";
import { getSiteBySlug } from "@/lib/sites";
import { brand } from "../../brand-font";
import { RemoveForm } from "./RemoveForm";

export const metadata: Metadata = { title: "Remove preview | SiteZero", robots: { index: false, follow: false } };

export default function RemovePage(props: PageProps<"/remove/[slug]">) {
  return (
    <main className={`${brand.variable} grid min-h-dvh place-items-center bg-surface px-6 font-brand text-navy`}>
      <div className="w-full max-w-md rounded-[20px] border border-line bg-white p-8 shadow-[0_8px_24px_rgba(11,27,63,.08)]">
        <Suspense>
          <Body {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function Body({ params }: PageProps<"/remove/[slug]">) {
  const { slug } = await params;
  const site = await getSiteBySlug(slug);
  const removable = site && site.status === "preview" && site.source !== "demo";
  if (!removable) {
    return (
      <>
        <h1 className="text-2xl font-extrabold">There&apos;s no preview to remove here</h1>
        <p className="mt-3 text-muted">This link doesn&apos;t match a preview. If something about your business is online that shouldn&apos;t be, email us and we&apos;ll take care of it.</p>
      </>
    );
  }
  if (site.content.removedAt) {
    return (
      <>
        <h1 className="text-2xl font-extrabold">This preview is already removed</h1>
        <p className="mt-3 text-muted">The preview of {site.business.name}&apos;s website is offline.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="text-2xl font-extrabold">Remove this preview?</h1>
      <p className="mt-3 text-muted">
        We built a free preview of a website for {site.business.name} from its public Google listing. It isn&apos;t live and search engines can&apos;t see it. Removing it takes it offline right away.
      </p>
      <RemoveForm slug={slug} />
    </>
  );
}
