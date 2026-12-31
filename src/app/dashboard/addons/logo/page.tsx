import { readdirSync } from "node:fs";
import { join } from "node:path";
import { Suspense } from "react";
import Link from "next/link";
import { addonPrice, hasAddon, BRAND_KIT_ON, DESIGNER_ON } from "@/lib/addons";
import { drawLogo, splitName } from "@/lib/logo/draw";
import { TRADE_ICONS, type IconId } from "@/lib/logo/icons";
import { svgsFor } from "@/lib/logo/builder";
import type { BuilderInput, LogoConfig, LogoType } from "@/lib/logo/types";
import { VIBES } from "@/lib/logo/vibes";
import { siteTheme } from "@/templates";
import { loadDashboard } from "../../_data";
import { AddonBuy } from "../../_components/AddonBuy";
import { LogoBuilder } from "../../_components/LogoBuilder";
import { Card, PageHeader, Shell } from "../../_components/Shell";
import { SignIn } from "../../_components/SignIn";
import { dashHref } from "../../_components/ui";

const FILES = [
  ["logo-primary", "Primary"],
  ["logo-for-dark-backgrounds", "For dark backgrounds"],
  ["logo-icon", "Icon only"],
  ["logo-black", "One color, black"],
  ["logo-white", "One color, white"],
] as const;

/** Designing takes a minute or two: the AI draws eight concepts, then reviews them. */
export const maxDuration = 300;

export default function LogoPage(props: PageProps<"/dashboard/addons/logo">) {
  return (
    <Suspense>
      <Logo {...props} />
    </Suspense>
  );
}

async function Logo({ searchParams }: PageProps<"/dashboard/addons/logo">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;
  const d = site.content.logoDesign;
  const base = `/api/logo/${site.slug}`;

  if (d?.final) {
    const kit = hasAddon(site, "brand_kit");
    return (
      <Shell site={site} embedded={embedded} active="addons" owner={session.via === "owner"}>
        <PageHeader title="Your logo" intro="It's on your website. Download any version below." />
        <Card>
          <div className="flex justify-center rounded-2xl bg-white p-6" dangerouslySetInnerHTML={{ __html: drawLogo(d.final).svg.replace("<svg ", '<svg style="max-width:100%;height:auto;max-height:160px" ') }} />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {FILES.map(([f, label]) => (
              <li key={f} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
                <span className="font-semibold">{label}</span>
                <span className="flex gap-2">
                  <a className="rounded-lg border-2 border-line px-3 py-1 text-sm font-bold hover:border-navy" href={`${base}/${f}.svg?download`}>SVG</a>
                  <a className="rounded-lg border-2 border-line px-3 py-1 text-sm font-bold hover:border-navy" href={`${base}/${f}.png?download`}>PNG</a>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">SVG for printers, sign and shirt shops. PNG (transparent) for social media and documents. Want a change? Write to support@mysitezero.com.</p>
        </Card>
        {kit ? (
          <Card><Link href={dashHref("/dashboard/brand-kit", embedded)} className="font-bold text-electric underline underline-offset-4">Open your brand kit</Link></Card>
        ) : (
          BRAND_KIT_ON && site.status === "active" && (
            <Card>
              <h2 className="text-xl font-extrabold">Add the brand kit to your logo for ${addonPrice(site, "brand_kit")}</h2>
              <p className="mt-1 text-muted">Colors, fonts, business cards, social images, letterhead, email signature and your brand voice, all built from this logo. <a href="/brand-kit-sample" target="_blank" rel="noopener" className="font-semibold text-electric underline underline-offset-4">See a sample</a></p>
              <div className="mt-4"><AddonBuy id="brand_kit" label="Add the brand kit to this logo" summary={`Brand kit, $${addonPrice(site, "brand_kit")} one time`} /></div>
            </Card>
          )
        )}
      </Shell>
    );
  }

  if (d?.manual?.paid) {
    return (
      <Shell site={site} embedded={embedded} active="addons" owner={session.via === "owner"}>
        <PageHeader title="Your logo" intro="A designer is working on it." />
        <Card><p>Thanks. A SiteZero designer will email you within one business day to talk through your logo. It shows up here, and on your website, as soon as you approve it.</p></Card>
      </Shell>
    );
  }

  const { main, sub } = splitName(site.business.name);
  const colors = site.content.brand ? { primary: site.content.brand.primary, accent: site.content.brand.accent ?? siteTheme(site).colors.primary } : null;
  const theme = siteTheme(site).colors;
  const siteColors = { primary: (colors?.primary ?? theme.primary).toUpperCase(), accent: (colors?.accent ?? theme.accent ?? "#F97316").toUpperCase(), ink: "#111827" };
  const saved = d?.input ? { ...d.input, icon: undefined, sub: undefined } : null;
  const defaults: BuilderInput = saved ?? { name: [main, sub].filter(Boolean).join(" ").slice(0, 40), industry: site.industry, types: [], palette: siteColors, brief: { vibes: [], uses: [] } };
  const icons = [...new Set([...(TRADE_ICONS[site.industry] ?? []), "house", "check", "shield", "truck", "hammer", "wrench", "sparkle", "hardhat"] as IconId[])];
  const trade = icons[0]!;
  const ex = (patch: Partial<LogoConfig>): string =>
    drawLogo({ name: defaults.name, type: "combination", style: "modern", face: 0, icon: trade, shape: "rounded", layout: "inline", upper: false, ...defaults.palette, ...patch }).svg;
  const typeExamples: Record<LogoType, string> = {
    combination: ex({ type: "combination" }),
    lettermark: ex({ type: "lettermark", shape: "circle" }),
    wordmark: ex({ type: "wordmark" }),
    emblem: ex({ type: "emblem", shape: "shield", upper: true }),
    boxed: ex({ type: "boxed", case: "lower", style: "eco" }),
    stack: ex({ type: "stack", case: "upper", style: "rugged" }),
  };
  const vibeExamples: Record<string, string> = Object.fromEntries(VIBES.map((v) => [v.id, ex({ ...v.sample })]));

  const opts = d?.options ?? [];
  const svgs = svgsFor(opts);

  return (
    <Shell site={site} embedded={embedded} active="addons" owner={session.via === "owner"}>
      <PageHeader title="Design your logo" intro="Fill in a short creative brief and see 6 logos made for your business. Free to try; you only pay when you pick one." />
      <LogoBuilder
        defaults={defaults}
        siteColors={siteColors}
        typeExamples={typeExamples}
        vibeExamples={vibeExamples}
        examples={brandExamples()}
        rounds={d?.rounds ?? 0}
        options={opts.map((config, i) => ({ config, svg: svgs[i]!, why: d?.reasons?.[i] ?? "" }))}
        refined={(d?.refine?.options ?? []).map((config, i) => ({ config, svg: svgsFor([config])[0]!, why: d?.refine?.reasons[i] ?? "" }))}
        refinesLeft={3 - (d?.refine?.count ?? 0)}
        {...((site.content.logo?.url ?? site.business.logo?.url) ? { currentLogo: site.content.logo?.url ?? site.business.logo?.url } : {})}
        live={site.status === "active"}
        prices={{ logo: addonPrice(site, "logo"), brandKit: addonPrice(site, "brand_kit"), upgrade: false }}
        brandKit={BRAND_KIT_ON}
        designer={DESIGNER_ON}
      />
    </Shell>
  );
}

/**
 * Brand example images for the style and vibe cards, from public/brand-examples, named
 * style-<type>-<n>.png or vibe-<vibe>-<n>.png (png, jpg, svg or webp). Cards without files show none.
 */
function brandExamples(): Record<string, string[]> {
  let files: string[] = [];
  try {
    files = readdirSync(join(process.cwd(), "public", "brand-examples")).filter((f) => /\.(png|jpe?g|svg|webp)$/i.test(f)).sort();
  } catch {
    return {};
  }
  const out: Record<string, string[]> = {};
  for (const f of files) {
    const key = f.match(/^((?:style|vibe)-[a-z]+)-/)?.[1];
    if (key) (out[key] ??= []).push(`/brand-examples/${f}`);
  }
  return out;
}
