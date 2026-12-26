import { Suspense } from "react";
import Link from "next/link";
import { PLANS } from "@/lib/plans";
import { claimUrl } from "@/lib/urls";
import { loadDashboard } from "../_data";
import { Badge, Card, PageHeader, Shell, btn } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";

export default function PlanPage(props: PageProps<"/dashboard/plan">) {
  return (
    <Suspense>
      <Plan {...props} />
    </Suspense>
  );
}

async function Plan({ searchParams }: PageProps<"/dashboard/plan">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;
  const current = PLANS.find((p) => p.id === site.plan);
  const inApp = session.via === "ghl";

  return (
    <Shell site={site} embedded={embedded} active="plan" owner={session.via === "owner"}>
      <PageHeader title="Plan & billing" intro={current ? `You're on ${current.name}.` : "Choose a plan to put your site live on your own domain."} />

      {current && (
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-extrabold">{current.name}</h2>
            {site.status === "active" ? <Badge tone="live">Active</Badge> : <Badge tone="warn">Ended</Badge>}
          </div>
          <p className="mt-2 text-muted">${current.monthly} a month. {current.summary}</p>
          <p className="mt-4">
            {inApp
              ? "Your card, invoices and plan changes are under billing in the SiteZero app."
              : "To change your card, see invoices or switch plans, chat with us and we'll take care of it."}
          </p>
          {!inApp && (
            <Link href="/contact" className={`${btn.secondary} mt-5`}>
              Chat with us
            </Link>
          )}
        </Card>
      )}

      <ul className="grid gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = p.id === site.plan;
          return (
            <li key={p.id} className={`flex flex-col rounded-[20px] border-2 bg-white p-6 md:p-7 ${isCurrent ? "border-electric" : "border-line"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold">{p.name}</h2>
                {isCurrent && <Badge tone="info">Your plan</Badge>}
              </div>
              <p className="mt-3 text-4xl font-extrabold">
                ${p.monthly}
                <span className="text-base font-bold text-muted"> a month</span>
              </p>
              <p className="mt-3 text-muted">{p.summary}</p>
              <ul className="mt-5 flex flex-1 flex-col gap-2.5 text-[15px]">
                {p.includes.map((i) => (
                  <li key={i} className="flex gap-2.5">
                    <span aria-hidden="true" className="font-bold text-success">✓</span>
                    {i}
                  </li>
                ))}
              </ul>
              {!current && (
                <a href={claimUrl(site.slug)} target={embedded ? "_top" : undefined} className={`${p.popular ? btn.primary : btn.secondary} mt-6`}>
                  Choose {p.name}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}
