import { Suspense } from "react";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { formatUs } from "@/lib/phone";
import { BUDGETS } from "@/templates/budgets";
import { loadDashboard } from "../_data";
import { ContentForm } from "../_components/ContentForm";
import { LivePreview } from "../_components/LivePreview";
import { defaultFaqs, defaultSteps, sectionChoices } from "@/templates/sections";
import { siteUrl } from "@/lib/urls";
import { hasServicePages } from "@/lib/features";
import { buildModel, reviewKey, shortName } from "@/templates/shared/model";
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
  const m = buildModel(site);
  const reviewOptions = (site.business.reviews ?? []).map((r) => ({ key: reviewKey(r), author: shortName(r.author), rating: r.rating, text: r.text, when: r.when }));
  const pages = hasServicePages(site) ? m.services.map((s) => ({ slug: s.slug, title: s.title, page: c.servicePages?.[s.slug] })) : null;
  const logo = c.logo ?? (site.business.logo ? { url: site.business.logo.url, light: site.business.logo.light } : undefined);

  return (
    <Shell site={site} embedded={embedded} active="content" owner={session.via === "owner"}>
      <LivePreview siteUrl={siteUrl(site)}>
      <PageHeader title="Content" intro="Your words, services, photos and page sections. Preview as you go, then save once and your site updates." />
      <ContentForm
        sections={{
          faqs: c.faqs?.length ? c.faqs : defaultFaqs(site.industry),
          customFaqs: Boolean(c.faqs?.length),
          steps: c.steps?.length ? c.steps : defaultSteps(site),
          customSteps: Boolean(c.steps?.length),
          hidden: c.hiddenSections ?? [],
          choices: sectionChoices(site),
        }}
        reviews={{ options: site.source === "demo" ? [] : reviewOptions, picks: c.featuredReviews ?? [] }}
        pages={pages}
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
      </LivePreview>
    </Shell>
  );
}
