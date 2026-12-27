import { Suspense } from "react";
import { siteUrl } from "@/lib/urls";
import { DNS_RECORDS } from "@/lib/vercel-domains";
import { loadDashboard } from "../_data";
import { DomainForm } from "../_components/DomainForm";
import { NewDomain } from "../_components/NewDomain";
import { getOwnerEmail } from "@/lib/sites";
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
  const purchase = site.content.domainPurchase;
  const ownerEmail = await getOwnerEmail(site.id);

  return (
    <Shell site={site} embedded={embedded} active="domain" owner={session.via === "owner"}>
      <PageHeader title="Domain" intro="The web address customers type to find you." />
      <Card>
        <DomainForm
          current={site.customDomain ?? null}
          records={DNS_RECORDS}
          boughtHere={Boolean(site.customDomain && purchase?.status === "registered" && purchase.domain === site.customDomain)}
        />
      </Card>
      {(!site.customDomain || purchase?.status === "pending" || purchase?.status === "failed") && (
        <Card>
          <h2 className="text-xl font-extrabold">Don&apos;t have a domain yet?</h2>
          {site.status === "active" ? (
            <>
              <p className="mt-2 mb-5 text-muted">Get one here, registered in your name. We connect it for you, no records to change.</p>
              <NewDomain
                embedded={embedded}
                business={site.business.name}
                purchase={purchase ? { domain: purchase.domain, status: purchase.status } : null}
                defaults={{
                  email: ownerEmail ?? "",
                  phone: site.business.phone ?? "",
                  address1: site.business.street ?? "",
                  city: site.business.city ?? "",
                  state: site.business.region && site.business.region.length === 2 ? site.business.region : "",
                  zip: site.business.postalCode ?? "",
                }}
              />
            </>
          ) : (
            <p className="mt-2 text-muted">
              Once your site is live you can get a domain here. Until then it stays at{" "}
              <span className="font-semibold break-all text-navy">{siteUrl({ ...site, customDomain: null }).replace(/^https?:\/\//, "")}</span>.
            </p>
          )}
        </Card>
      )}
    </Shell>
  );
}
