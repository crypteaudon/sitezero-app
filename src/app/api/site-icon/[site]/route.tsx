import { ImageResponse } from "next/og";
import { drawLogo } from "@/lib/logo/draw";
import { png } from "@/lib/logo/render";
import { textOn } from "@/lib/color";
import { resolveSite } from "@/lib/sites";
import { siteTheme } from "@/templates";

/** A customer site's browser icon: the business initial on its brand color (not SiteZero's). */
export async function GET(_req: Request, ctx: RouteContext<"/api/site-icon/[site]">) {
  const { site: key } = await ctx.params;
  const site = await resolveSite(decodeURIComponent(key));
  // A logo made in the logo builder: use its icon.
  if (site?.content.logoDesign?.final) {
    const svg = drawLogo(site.content.logoDesign.final, "icon").svg;
    return new Response(new Uint8Array(png(svg, 180)), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
  }
  const bg = site?.content.brand?.primary ?? (site ? siteTheme(site).colors.primary : "#0B1B3F");
  const letter = (site?.business.name.replace(/^the\s+/i, "").match(/[A-Za-z0-9]/)?.[0] ?? "•").toUpperCase();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: bg,
          color: textOn(bg),
          borderRadius: 40,
          fontSize: 120,
          fontWeight: 800,
          fontFamily: "sans-serif",
        }}
      >
        {letter}
      </div>
    ),
    { width: 180, height: 180, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
