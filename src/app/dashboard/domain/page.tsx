import { Suspense } from "react";
import { siteUrl } from "@/lib/urls";
import { DNS_RECORDS } from "@/lib/vercel-domains";
import { loadDashboard } from "../_data";
import { DomainForm } from "../_components/DomainForm";
import { Card, PageHeader, Shell } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";

export default function DomainPage(props: PageProps<"/dashboard/domain">) {
  return (
    <Suspense>
      <Domain {...props} />
    </Suspense>
  );
}

async function Domain({ searchParams }: PageProps<"/dashboard/domain">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;

  return (
    <Shell site={site} embedded={embedded} active="domain" owner={session.via === "owner"}>
      <PageHeader title="Domain" intro="The web address customers type to find you." />
      <Card>
        <DomainForm current={site.customDomain ?? null} records={DNS_RECORDS} />
      </Card>
      <Card>
        <h2 className="text-xl font-extrabold">Don&apos;t have a domain yet?</h2>
        <p className="mt-2 text-muted">
          Chat with us and we&apos;ll help you pick one and register it in your name. Until then your site stays at{" "}
          <span className="font-semibold break-all text-navy">{siteUrl({ ...site, customDomain: null }).replace(/^https?:\/\//, "")}</span>.
        </p>
      </Card>
    </Shell>
  );
}
