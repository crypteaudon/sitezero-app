import { Suspense } from "react";
import Link from "next/link";
import { ADDONS, addonPrice, finishAddonCheckout, hasAddon, syncAddons } from "@/lib/addons";
import { drawLogo } from "@/lib/logo/draw";
import { SAMPLE_LOGOS } from "@/lib/logo/sample";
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
          {added.name} is added.{" "}
          {added.id === "estimate"
            ? "Set your prices below and they show on your site right away."
            : site.content.logoDesign?.final
              ? "Your logo is on your website now."
              : site.content.logoDesign?.manual?.paid
                ? "A designer will email you within one business day."
                : "Design your logo below."}
        </p>
      )}
      {!live && (
        <Card>
          <p className="text-muted">Add-ons are for live sites. <Link href={dashHref("/dashboard/plan", embedded)} className="font-semibold text-electric underline underline-offset-4">Choose a plan</Link> to put your site live first.</p>
        </Card>
      )}

      <Card>
        <h2 className="text-xl font-extrabold">Sample logos from the logo builder</h2>
        <p className="mt-1 text-muted">Made-up businesses, to show the kinds of logos you can make. <a href="/brand-kit-sample" target="_blank" rel="noopener" className="font-semibold text-electric underline underline-offset-4">See a sample brand kit</a></p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLE_LOGOS.map((s) => (
            <li key={s.config.name} className="flex flex-col gap-2 rounded-2xl border border-line p-4">
              <span className="flex h-32 items-center justify-center" dangerouslySetInnerHTML={{ __html: drawLogo(s.config).svg.replace("<svg ", '<svg style="max-width:100%;height:auto;max-height:120px" ') }} />
              <span className="text-sm text-muted">Sample · {s.trade}</span>
            </li>
          ))}
        </ul>
      </Card>

      {(() => {
        const logo = ADDONS.find((a) => a.id === "logo")!;
        const kit = ADDONS.find((a) => a.id === "brand_kit")!;
        const d = site.content.logoDesign;
        const hasKit = hasAddon(site, "brand_kit");
        const hasLogo = hasAddon(site, "logo");
        return (
          <Card id="logo">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-extrabold">Logo design</h2>
              {hasLogo && <Badge tone="live">{hasKit ? "Logo and brand kit added" : "Added"}</Badge>}
            </div>
            <p className="mt-1 max-w-2xl text-muted">{logo.blurb} Get the logo on its own, or the logo with a full brand kit built from it.</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {[logo, kit].map((a) => (
                <div key={a.id} className={`flex flex-col rounded-2xl border-2 p-5 ${a.id === "brand_kit" ? "border-electric" : "border-line"}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-lg font-extrabold">{a.id === "logo" ? "Logo" : "Logo + brand kit"}</h3>
                    <p className="text-2xl font-extrabold">${a.price}<span className="text-base font-semibold text-muted"> one time</span></p>
                  </div>
                  <ul className="mt-3 grid gap-1.5">
                    {a.includes.map((x) => (
                      <li key={x} className="flex gap-2"><span aria-hidden="true" className="text-success">✓</span>{x}</li>
                    ))}
                  </ul>
                  {a.id === "brand_kit" && <a href="/brand-kit-sample" target="_blank" rel="noopener" className="mt-3 text-sm font-semibold text-electric underline underline-offset-4">See a sample brand kit</a>}
                </div>
              ))}
            </div>
            <div className="mt-5">
              {d?.final ? (
                <div className="flex flex-wrap items-center gap-4">
                  <Link href={dashHref("/dashboard/addons/logo", embedded)} className="font-bold text-electric underline underline-offset-4">Get your logo files</Link>
                  {hasKit ? (
                    <Link href={dashHref("/dashboard/brand-kit", embedded)} className="font-bold text-electric underline underline-offset-4">Open your brand kit</Link>
                  ) : (
                    live && <AddonBuy id="brand_kit" label={`Add the brand kit to your logo for $${addonPrice(site, "brand_kit")}`} summary={`Brand kit for your logo, $${addonPrice(site, "brand_kit")} one time`} />
                  )}
                </div>
              ) : hasLogo ? (
                <p className="text-muted">A designer is working on your logo. Questions? Write to support@mysitezero.com.</p>
              ) : (
                <Link href={dashHref("/dashboard/addons/logo", embedded)} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-electric px-6 font-bold text-white hover:bg-electric-deep">
                  {d?.rounds ? "Back to my logo options" : "Design your logo"}
                </Link>
              )}
              <p className="mt-2 text-sm text-muted">The brand kit is built from the logo we design with you, so it starts in the logo builder.</p>
            </div>
          </Card>
        );
      })()}

      {ADDONS.filter((a) => a.id !== "logo" && a.id !== "brand_kit").map((a) => {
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
                ${addonPrice(site, a.id)}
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
                ) : a.id === "brand_kit" && site.content.logoDesign?.final ? (
                  <Link href={dashHref("/dashboard/brand-kit", embedded)} className="font-bold text-electric underline underline-offset-4">Open your brand kit</Link>
                ) : site.content.logoDesign?.final ? (
                  <Link href={dashHref("/dashboard/addons/logo", embedded)} className="font-bold text-electric underline underline-offset-4">Get your logo files</Link>
                ) : (
                  <p className="text-muted">A designer is working on your logo. Questions? Write to support@mysitezero.com.</p>
                )
              ) : a.id === "brand_kit" && site.content.logoDesign?.final ? (
                live && <AddonBuy id="brand_kit" label={`Add the brand kit for $${addonPrice(site, "brand_kit")}`} summary={`Brand kit, $${addonPrice(site, "brand_kit")} one time`} />
              ) : a.id === "logo" || a.id === "brand_kit" ? (
                <Link href={dashHref("/dashboard/addons/logo", embedded)} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-electric px-6 font-bold text-white hover:bg-electric-deep">
                  {site.content.logoDesign?.rounds ? "Back to my logo options" : "Design your logo"}
                </Link>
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
