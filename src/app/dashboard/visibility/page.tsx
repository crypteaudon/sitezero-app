import { Suspense } from "react";
import Link from "next/link";
import type { Site } from "@/lib/types";
import { dashHref, loadDashboard } from "../_data";
import { Badge, Card, PageHeader, Shell, btn } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";

export default function VisibilityPage(props: PageProps<"/dashboard/visibility">) {
  return (
    <Suspense>
      <Visibility {...props} />
    </Suspense>
  );
}

/** Built into every site; nothing for the owner to do. */
const BUILT_IN = [
  "Page titles and descriptions written for your trade and town",
  "A sitemap search engines can read",
  "Your business details marked up for Google and AI search",
  "Open to AI search tools such as ChatGPT, Gemini and Perplexity",
  "Fast on phones, with secure https",
];

/** Things the owner controls that help people find and choose them. */
function tips(site: Site) {
  const c = site.content;
  return [
    { done: (site.business.reviewCount ?? 0) >= 10, label: "Get at least 10 Google reviews", detail: "Ask happy customers right after a job." },
    { done: Boolean(c.about && c.about.length > 200), label: "Write a full About section", detail: "Say how long you've worked and where. Search and AI tools quote it." },
    { done: (c.serviceAreas?.length ?? 0) >= 3, label: "List the towns you serve", detail: "Add each city or neighborhood you'd drive to." },
    { done: (c.photos?.length ?? 0) >= 3, label: "Add photos of your own work", detail: "Real jobs build more trust than stock pictures." },
    { done: Boolean(site.customDomain), label: "Use your own domain", detail: "Google and AI search list your site once it's on your own domain. Your name in the address also helps people remember and trust you." },
  ];
}

async function Visibility({ searchParams }: PageProps<"/dashboard/visibility">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;
  const b = site.business;
  const list = tips(site);

  return (
    <Shell site={site} embedded={embedded} active="visibility" owner={session.via === "owner"}>
      <PageHeader title="Visibility" intro="How people find you on Google and in AI search, and what you can do to help." />
      {site.status === "active" && !site.customDomain && (
        <Card>
          <h2 className="text-xl font-extrabold">Connect your domain to show up in search</h2>
          <p className="mt-2 max-w-2xl text-muted">
            Your site is live at its SiteZero address, which works for sharing but stays out of Google and AI search. Once it&apos;s on your own domain, search engines can find and list it.
          </p>
          <Link href={dashHref("/dashboard/domain", embedded)} className={`${btn.primary} mt-5`}>
            Connect a domain
          </Link>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <h2 className="text-xl font-extrabold">Google rating</h2>
          {b.rating ? (
            <>
              <p className="mt-4 text-5xl font-extrabold">
                {b.rating.toFixed(1)}
                <span className="ml-2 text-xl font-bold text-muted">out of 5</span>
              </p>
              <p className="mt-2 text-muted">
                From {b.reviewCount ?? 0} Google {b.reviewCount === 1 ? "review" : "reviews"}. Your site shows your best ones.
              </p>
            </>
          ) : (
            <p className="mt-3 text-muted">We couldn&apos;t find Google reviews for your business yet.</p>
          )}
        </Card>

        <Card>
          <h2 className="text-xl font-extrabold">Ways to stand out</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {list.map((t) => (
              <li key={t.label} className="flex gap-3">
                <span aria-hidden="true" className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${t.done ? "bg-success text-white" : "border-2 border-line"}`}>
                  {t.done ? "✓" : ""}
                </span>
                <span>
                  <span className={`block font-semibold ${t.done ? "text-muted" : ""}`}>
                    {t.label}
                    <span className="sr-only">{t.done ? " (done)" : " (to do)"}</span>
                  </span>
                  {!t.done && <span className="text-sm text-muted">{t.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
          <Link href={dashHref("/dashboard/content", embedded)} className={`${btn.secondary} mt-6`}>
            Edit content
          </Link>
        </Card>
      </div>

      <Card>
        <h2 className="text-xl font-extrabold">Built into your site</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {BUILT_IN.map((item) => (site.customDomain || !item.startsWith("Open to AI search") ? item : `${item}, once your domain is connected`)).map((item) => (
            <li key={item} className="flex gap-3">
              <span aria-hidden="true" className="font-bold text-success">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-extrabold">Google search results</h2>
            <Badge tone="info">Coming soon</Badge>
          </div>
          <p className="mt-2 text-muted">How often your site shows on Google and which searches bring people in.</p>
        </Card>
        <Card dark>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-extrabold">AI visibility report</h2>
            {site.plan === "ai" && !site.content.ai?.firstReportAt && <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">Coming soon</span>}
          </div>
          <p className="mt-2 text-[#C9D6F5]">
            Each month, see how ChatGPT, Gemini and Perplexity answer when someone asks for your trade in your town.
            {site.plan === "ai"
              ? site.content.ai?.firstReportAt
                ? ` Your first report was sent ${new Date(site.content.ai.firstReportAt).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/New_York" })}.`
                : " Your first report arrives once it launches."
              : " Included with Site + AI."}
          </p>
          {site.plan !== "ai" && (
            <Link href={dashHref("/dashboard/plan", embedded)} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-white px-6 font-bold text-navy hover:bg-sky">
              See Site + AI
            </Link>
          )}
        </Card>
      </div>
    </Shell>
  );
}
