import { Suspense } from "react";
import Link from "next/link";
import { hasAddon } from "@/lib/addons";
import { brandSourceFor } from "@/lib/logo/deliver";
import { loadDashboard } from "../_data";
import { BrandKitView } from "../_components/BrandKitView";
import { Card, PageHeader, Shell } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";
import { dashHref } from "../_components/ui";

export default function BrandKitPage(props: PageProps<"/dashboard/brand-kit">) {
  return (
    <Suspense>
      <BrandKit {...props} />
    </Suspense>
  );
}

async function BrandKit({ searchParams }: PageProps<"/dashboard/brand-kit">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;
  const src = hasAddon(site, "brand_kit") ? brandSourceFor(site) : null;
  return (
    <Shell site={site} embedded={embedded} active="addons" owner={session.via === "owner"}>
      {src ? (
        <BrandKitView src={src} />
      ) : (
        <>
          <PageHeader title="Brand kit" intro="Your logo plus everything that makes the business look the same everywhere." />
          <Card>
            <p className="text-muted">
              {hasAddon(site, "brand_kit") ? "A designer is finishing your logo. Your brand kit appears here as soon as it's done." : "You don't have a brand kit yet."}{" "}
              <Link href={dashHref("/dashboard/addons#brand_kit", embedded)} className="font-semibold text-electric underline underline-offset-4">See Add-ons</Link>
            </p>
          </Card>
        </>
      )}
    </Shell>
  );
}
