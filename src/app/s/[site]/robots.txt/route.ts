import { isIndexable } from "@/lib/features";
import { resolveSite } from "@/lib/sites";
import { siteUrl } from "@/lib/urls";

// Each customer site's robots.txt. Live sites welcome search engines and AI search crawlers
// (Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot and others) so the
// business can be found and cited. Previews and samples ask every crawler to stay out.
export async function GET(_req: Request, ctx: RouteContext<"/s/[site]/robots.txt">) {
  const site = await resolveSite((await ctx.params).site);
  const body =
    site && isIndexable(site)
      ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl(site)}/sitemap.xml\n`
      : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
