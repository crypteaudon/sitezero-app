import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdmin, getAdminSite } from "@/lib/admin";
import { optionsFor } from "@/lib/logo/builder";
import { PALETTES } from "@/lib/logo/options";
import { AdminShell } from "../../../_components/AdminShell";
import { LogoStudio } from "../../../_components/LogoStudio";
import { Panel } from "../../../_components/ui";

export default function LogoStudioPage(props: PageProps<"/admin/sites/[slug]/logo">) {
  return (
    <Suspense>
      <Studio {...props} />
    </Suspense>
  );
}

async function Studio({ params }: PageProps<"/admin/sites/[slug]/logo">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const { slug } = await params;
  const site = await getAdminSite(slug);
  if (!site || site.source === "demo") notFound();
  const d = site.content.logoDesign;
  const p = PALETTES[0]!;
  const start =
    d?.final ??
    d?.options?.[0] ??
    optionsFor(d?.input ?? { name: site.business.name, industry: site.industry, types: [], palette: { primary: p.primary, accent: p.accent, ink: p.ink } }, 1)[0]!;
  return (
    <AdminShell admin={admin} active="sites">
      <p><Link href={`/admin/sites/${slug}`} className="font-semibold text-electric underline underline-offset-4">Back to {site.business.name}</Link></p>
      <h1 className="text-3xl font-extrabold">Logo studio</h1>
      {d?.manual && (
        <Panel title="Their request">
          <p><strong>Notes:</strong> {d.manual.notes || "(none)"}</p>
          {d.input?.brief && (
            <p className="mt-2 text-sm">
              <strong>Brief:</strong> vibe {d.input.brief.vibes.join(" + ") || "any"}; styles {d.input.types.join("/") || "any"}; goes on {d.input.brief.uses.join(", ") || "not said"}
              {d.input.brief.different ? `; why people pick them: ${d.input.brief.different}` : ""}{d.input.brief.avoid ? `; hard no's: ${d.input.brief.avoid}` : ""}
            </p>
          )}
          <p className="text-sm text-muted">Asked {new Date(d.manual.requestedAt).toLocaleDateString()} · {d.manual.product === "brand_kit" ? "Brand kit" : "Logo"} · {d.manual.paid ? "Paid" : "Not paid yet"}</p>
        </Panel>
      )}
      <Panel title={d?.final ? "Delivered logo (change and deliver again)" : "Build their logo"}>
        <LogoStudio slug={slug} start={start} />
      </Panel>
    </AdminShell>
  );
}
