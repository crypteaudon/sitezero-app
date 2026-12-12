import { hasServicePages, isIndexable } from "@/lib/features";
import { resolveSite } from "@/lib/sites";
import { buildModel } from "@/templates/shared/model";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Each live customer site's sitemap: the home page and, on plans that include them, its
// service pages.
export async function GET(_req: Request, ctx: RouteContext<"/s/[site]/sitemap.xml">) {
  const site = await resolveSite((await ctx.params).site);
  if (!site || !isIndexable(site)) return new Response("Not found", { status: 404 });
  const m = buildModel(site);
  const lastmod = (site.content.research?.at ?? site.createdAt).slice(0, 10);
  const urls = [m.url, ...(hasServicePages(site) ? m.services.flatMap((s) => (s.href ? [s.href] : [])) : [])];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
