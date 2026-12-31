import { hasAddon } from "@/lib/addons";
import { DONTS, iconLibrary, type BrandSource } from "@/lib/logo/brand";
import { brandSourceFor } from "@/lib/logo/deliver";
import { drawLogo } from "@/lib/logo/draw";
import type { IconId } from "@/lib/logo/icons";
import { brandKitZip, png, VARIANTS } from "@/lib/logo/render";
import { SAMPLE_BRAND } from "@/lib/logo/sample";
import { TEMPLATES, clearSpaceSvg, dontSvg, iconSvg, signatureHtml, templateSvg, type TemplateId } from "@/lib/logo/templates";
import type { LogoVariant } from "@/lib/logo/types";
import { getSiteBySlug } from "@/lib/sites";
import { APP_ORIGIN } from "@/lib/urls";


const VARIANT_BY_FILE: Record<string, LogoVariant> = {
  "logo-primary": "primary",
  "logo-for-dark-backgrounds": "dark",
  "logo-icon": "icon",
  "logo-black": "mono-black",
  "logo-white": "mono-white",
};

/**
 * Delivered logo files and brand kit files. Logos are public (they're on the business's website);
 * brand kit files need the Brand kit add-on. "sample-kit" serves the made-up sample business.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/logo/[slug]/[file]">) {
  const { slug, file } = await ctx.params;
  let src: BrandSource | null;
  let kit: boolean;
  if (slug === "sample-kit") {
    src = SAMPLE_BRAND;
    kit = true;
  } else {
    const site = await getSiteBySlug(slug);
    src = site ? brandSourceFor(site) : null;
    kit = Boolean(site && hasAddon(site, "brand_kit"));
  }
  if (!src) return new Response("Not found", { status: 404 });

  const versioned = new URL(req.url).searchParams.has("v");
  const cache = { "Cache-Control": versioned || slug === "sample-kit" ? "public, max-age=31536000, immutable" : "public, max-age=300" };
  const download = new URL(req.url).searchParams.has("download");
  const name = (ext: string, base: string) => `${src.name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${base}.${ext}`;
  const disp = (fname: string): Record<string, string> => (download ? { "Content-Disposition": `attachment; filename="${fname}"` } : {});
  const m = file.match(/^([a-z0-9-]+)\.(svg|png|zip|html)$/);
  if (!m) return new Response("Not found", { status: 404 });
  const [, base, ext] = m as unknown as [string, string, "svg" | "png" | "zip" | "html"];

  const svgRes = (s: string) => new Response(s, { headers: { "Content-Type": "image/svg+xml", ...cache, ...disp(name("svg", base)) } });
  const pngRes = (s: string, w?: number) => new Response(new Uint8Array(png(s, w)), { headers: { "Content-Type": "image/png", ...cache, ...disp(name("png", base)) } });

  const variant = VARIANT_BY_FILE[base];
  if (variant && VARIANTS.includes(variant)) {
    const d = drawLogo(src.config, variant);
    return ext === "svg" ? svgRes(d.svg) : ext === "png" ? pngRes(d.svg, variant === "icon" ? 1024 : 2000) : new Response("Not found", { status: 404 });
  }

  if (!kit) return new Response("Brand kit files come with the Brand kit add-on.", { status: 403 });

  const logoPng = slug === "sample-kit" ? `${APP_ORIGIN}/api/logo/sample-kit/logo-primary.png` : `${APP_ORIGIN}/api/logo/${slug}/logo-primary.png`;
  if (base === "brand-kit" && ext === "zip") {
    return new Response(new Uint8Array(brandKitZip(src, logoPng)), {
      headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${name("zip", "brand-kit")}"`, "Cache-Control": "private, no-store" },
    });
  }
  if (base === "email-signature" && ext === "html") {
    return new Response(`<!doctype html><meta charset="utf-8"><title>Email signature</title>${signatureHtml(src, logoPng)}`, { headers: { "Content-Type": "text/html; charset=utf-8", ...cache } });
  }
  if (base === "clear-space") return ext === "svg" ? svgRes(clearSpaceSvg(src.config)) : pngRes(clearSpaceSvg(src.config), 1200);
  const t = base.match(/^template-([a-z-]+)$/)?.[1];
  const tpl = TEMPLATES.find((x) => x.id === t);
  if (tpl) {
    const s = templateSvg(src, tpl.id as TemplateId);
    return ext === "svg" ? svgRes(s) : pngRes(s, new URL(req.url).searchParams.has("small") ? Math.min(900, tpl.w) : tpl.w);
  }
  const dont = base.match(/^dont-([a-z]+)$/)?.[1];
  if (dont && DONTS.some((x) => x.id === dont)) return ext === "svg" ? svgRes(dontSvg(src.config, dont)) : pngRes(dontSvg(src.config, dont), 960);
  const icon = base.match(/^icon-([a-z]+)$/)?.[1] as IconId | undefined;
  if (icon && iconLibrary(src.industry).includes(icon)) return ext === "svg" ? svgRes(iconSvg(icon, src.config.primary)) : pngRes(iconSvg(icon, src.config.primary, 256));
  return new Response("Not found", { status: 404 });
}
