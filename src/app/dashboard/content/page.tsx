import { Suspense } from "react";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { formatUs } from "@/lib/phone";
import { BUDGETS } from "@/templates/budgets";
import { loadDashboard } from "../_data";
import { ContentForm } from "../_components/ContentForm";
import { PhotoTexting, SpanishToggle } from "../_components/ExtrasCards";
import { PageHeader, Shell } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";

export default function ContentPage(props: PageProps<"/dashboard/content">) {
  return (
    <Suspense>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ searchParams }: PageProps<"/dashboard/content">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;
  const c = site.content;
  const logo = c.logo ?? (site.business.logo ? { url: site.business.logo.url, light: site.business.logo.light } : undefined);

  return (
    <Shell site={site} embedded={embedded} active="content" owner={session.via === "owner"}>
      <PageHeader title="Content" intro="Your words, services and photos. Save once and your site updates." />
      <ContentForm
        initial={{
          headline: c.headline ?? "",
          subheadline: c.subheadline ?? "",
          about: c.about ?? "",
          services: c.services?.length ? c.services : INDUSTRY_PROFILES[site.industry].defaultServices,
          areas: c.serviceAreas?.length ? c.serviceAreas : site.business.city ? [site.business.city] : [],
          showOpenDays: !c.hideOpenDays,
          photos: c.photos ?? [],
          logo,
          ownLogo: Boolean(c.logo),
          askBudget: BUDGETS[site.industry] ? !c.hideBudget : null,
        }}
      />
      <PhotoTexting phones={(c.photoPhones ?? []).map(formatUs)} connected={Boolean(site.ghlLocationId) && site.status === "active" && c.texting?.status === "approved"} />
      <SpanishToggle on={Boolean(c.spanish)} updatedAt={c.spanish?.updatedAt} />
    </Shell>
  );
}
