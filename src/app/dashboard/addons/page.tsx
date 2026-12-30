import { Suspense } from "react";
import Link from "next/link";
import { ADDONS, finishAddonCheckout, hasAddon, syncAddons } from "@/lib/addons";
import { getSiteForDashboard } from "@/lib/sites";
import { buildModel } from "@/templates/shared/model";
import { loadDashboard } from "../_data";
import { AddonBuy } from "../_components/AddonBuy";
import { EstimateEditor } from "../_components/EstimateEditor";
import { Badge, Card, PageHeader, Shell } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";
import { dashHref } from "../_components/ui";

export default function AddonsPage(props: PageProps<"/dashboard/addons">) {
  return (
    <Suspense>
      <Addons {...props} />
    </Suspense>
  );
}

async function Addons({ searchParams }: PageProps<"/dashboard/addons">) {
  const sp = await searchParams;
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { embedded, session } = dash;
  let site = dash.site;
  let justAdded: string | null = null;
  if (typeof sp.paid === "string") {
    justAdded = await finishAddonCheckout(site, sp.paid).catch((err) => {
      console.error("finishAddonCheckout:", err);
      return null;
    });
    if (justAdded) site = (await getSiteForDashboard(site.id)) ?? site;
  }
  if (site.content.addons) {
    await syncAddons(site).catch((err) => console.error("add-on sync:", err));
    site = (await getSiteForDashboard(site.id)) ?? site;
  }
  const live = site.status === "active";
  const added = justAdded ? ADDONS.find((a) => a.id === justAdded) : null;

  return (
    <Shell site={site} embedded={embedded} active="addons" owner={session.via === "owner"}>
      <PageHeader title="Add-ons" intro="Extras for your business, added in a minute. Monthly add-ons can be canceled any time under Plan & billing, Manage billing." />

      {added && (
        <p role="status" className="rounded-xl bg-success/10 p-4 font-semibold text-success">
          {added.name} is added. {added.id === "estimate" ? "Set your prices below and they show on your site right away." : "We'll email you within one business day to get started."}
        </p>
      )}
      {!live && (
        <Card>
          <p className="text-muted">Add-ons are for live sites. <Link href={dashHref("/dashboard/plan", embedded)} className="font-semibold text-electric underline underline-offset-4">Choose a plan</Link> to put your site live first.</p>
        </Card>
      )}

      {ADDONS.map((a) => {
        const owned = hasAddon(site, a.id);
        const included = owned && !site.content.addons?.[a.id] && a.includedIn?.includes(site.plan ?? "");
        return (
          <Card key={a.id} id={a.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-extrabold">{a.name}</h2>
                  {owned && <Badge tone="live">{included ? "Included in your plan" : "Added"}</Badge>}
                </div>
                <p className="mt-1 text-muted">{a.blurb}</p>
              </div>
              <p className="text-2xl font-extrabold">
                ${a.price}
                <span className="text-base font-semibold text-muted">{a.monthly ? "/month" : " one time"}</span>
              </p>
            </div>
            <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
              {a.includes.map((x) => (
                <li key={x} className="flex gap-2"><span aria-hidden="true" className="text-success">✓</span>{x}</li>
              ))}
            </ul>
            {a.includedIn && !owned && <p className="mt-3 text-sm text-muted">Included free in Site + AI.</p>}
            <div className="mt-5">
              {owned ? (
                a.id === "estimate" ? (
                  <>
                    <h3 className="text-lg font-bold">Your price ranges</h3>
                    <EstimateEditor services={buildModel(site).services.map((s) => s.title)} current={site.content.estimates ?? []} />
                  </>
                ) : (
                  <p className="text-muted">We&apos;re on it. Questions? Reply to your confirmation email or write to support@mysitezero.com.</p>
                )
              ) : (
                live && <AddonBuy id={a.id} label={`Add ${a.name}`} summary={`${a.name}, $${a.price}${a.monthly ? " a month, cancel any time" : " one time"}`} />
              )}
            </div>
          </Card>
        );
      })}
    </Shell>
  );
}
