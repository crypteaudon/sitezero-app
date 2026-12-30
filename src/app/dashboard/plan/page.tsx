import { Suspense } from "react";
import { pausable, PLANS, SCREENER, TEXTING_PLANS, WINTER_PAUSE } from "@/lib/plans";
import { syncSiteBilling } from "@/lib/billing";
import { getOwnerEmail, getSiteForDashboard } from "@/lib/sites";
import { TextingSetup } from "../_components/TextingSetup";
import { BillingButton } from "../_components/BillingButton";
import { ChangePlanButton } from "../_components/ChangePlanButton";
import { BookingSetup } from "../_components/BookingSetup";
import { ScreenerForm, WinterPauseForm } from "../_components/AddonForms";
import { claimUrl } from "@/lib/urls";
import { loadDashboard } from "../_data";
import { Badge, Card, PageHeader, Shell, btn } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";
import { PasswordForm } from "../_components/PasswordForm";
import { hasPassword } from "@/lib/owner-password";

export default function PlanPage(props: PageProps<"/dashboard/plan">) {
  return (
    <Suspense>
      <Plan {...props} />
    </Suspense>
  );
}

async function Plan({ searchParams }: PageProps<"/dashboard/plan">) {
  const sp = await searchParams;
  const changedTo = typeof sp.changed === "string" ? /^(up|down)-(site|leads|ai)$/.exec(sp.changed) : null;
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { embedded, session } = dash;
  // Pick up plan changes and cancellations made in the billing portal.
  await syncSiteBilling(dash.site).catch((err) => console.error("billing sync:", err));
  const site = (await getSiteForDashboard(dash.site.id)) ?? dash.site;
  const current = PLANS.find((p) => p.id === site.plan);
  // Texting setup only on plans that text (a downgrade hides it; an upgrade brings it back).
  const textingPlan = Boolean(current && TEXTING_PLANS.includes(current.id) && site.status === "active");
  const texting = textingPlan ? (site.content.texting ?? { status: "needs_info" as const }) : null;
  const ownerEmail = await getOwnerEmail(site.id);
  const passwordSet = await hasPassword(ownerEmail);

  return (
    <Shell site={site} embedded={embedded} active="plan" owner={session.via === "owner"}>
      <PageHeader title="Plan & billing" intro={current ? `You're on ${current.name}.` : "Choose a plan to put your site live on your own domain."} />

      {changedTo && changedTo[2] === site.plan && current && (
        <p role="status" className="rounded-xl bg-success/10 p-4 font-semibold text-success">
          {changedTo[1] === "up"
            ? `You're on ${current.name}. Any difference for the rest of this billing period was charged to your card on file.${TEXTING_PLANS.includes(current.id) ? " Next: texting setup, just below." : ""}`
            : `You're on ${current.name}. The unused part of your old plan comes off your next bill.`}
        </p>
      )}

      {current && (
        <Card>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-extrabold">{current.name}</h2>
            {site.status === "active" ? <Badge tone="live">Active</Badge> : <Badge tone="warn">Ended</Badge>}
          </div>
          <p className="mt-2 text-muted">${current.monthly} a month. {current.summary}</p>
          <p className="mt-4">Change your card, download invoices or cancel. It opens Stripe, our secure payment provider, in a new tab. To change plans, use the plan cards below.</p>
          <BillingButton />
        </Card>
      )}

      {ownerEmail && (
        <Card id="password" className="scroll-mt-6">
          <PasswordForm email={ownerEmail} has={passwordSet} />
        </Card>
      )}

      {texting && (
        <Card id="texting" className="scroll-mt-6">
          <TextingSetup
            status={texting.status}
            note={"note" in texting ? texting.note : undefined}
            defaults={{
              legalName: site.business.name,
              email: ownerEmail ?? "",
              phone: site.business.phone ?? "",
              street: site.business.street ?? "",
              city: site.business.city ?? "",
              state: site.business.region && site.business.region.length === 2 ? site.business.region : "",
              zip: site.business.postalCode ?? "",
            }}
          />
        </Card>
      )}

      {textingPlan && (
        <Card id="booking" className="scroll-mt-6">
          <BookingSetup
            enabled={Boolean(site.content.booking?.enabled)}
            calendarName={site.content.booking?.calendarName}
            bookingUrl={site.content.booking?.url}
            connectUrl={site.ghlLocationId ? `https://app.mysitezero.com/v2/location/${site.ghlLocationId}/settings/calendars?section=calendars` : null}
            embedded={embedded}
          />
        </Card>
      )}

      {current && site.status === "active" && !SCREENER.includedIn.includes(current.id) && (
        <Card>
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-extrabold">{SCREENER.name}</h2>
                <Badge tone="info">Add-on · ${SCREENER.monthly}/mo</Badge>
              </div>
              <p className="mt-2 text-muted">{SCREENER.summary}</p>
              <ul className="mt-4 flex flex-col gap-2 text-[15px]">
                {SCREENER.includes.map((i) => (
                  <li key={i} className="flex gap-2.5">
                    <span aria-hidden="true" className="font-bold text-success">✓</span>
                    {i}
                  </li>
                ))}
              </ul>
            </div>
            <ScreenerForm requested={site.content.screener} />
          </div>
        </Card>
      )}

      {current && site.status === "active" && pausable(site.industry) && (
        <Card>
          <h2 className="text-xl font-extrabold">Winter pause</h2>
          <p className="mt-2 mb-5 max-w-2xl text-muted">
            Slow season? Pay ${WINTER_PAUSE.monthly} a month for up to {WINTER_PAUSE.maxMonths} months. Your website, domain and reviews stay up; texting, booking and AI switch off until you&apos;re back.
          </p>
          <WinterPauseForm maxMonths={WINTER_PAUSE.maxMonths} requested={site.content.winterPause} />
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
              {current && site.status === "active" && !isCurrent && (
                <ChangePlanButton plan={p.id} name={p.name} monthly={p.monthly} currentMonthly={current.monthly} primary={p.monthly > current.monthly} />
              )}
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
