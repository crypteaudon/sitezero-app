import { connection } from "next/server";
import { getAdmin, getAdminSite } from "@/lib/admin";
import { designOptions, refineOption } from "@/lib/logo/ai";
import { drawLogo, onBackground } from "@/lib/logo/draw";
import { png } from "@/lib/logo/render";

/** Options as PNG images: heavy symbols can freeze a page of inline SVGs. */
const pic = (c: Parameters<typeof drawLogo>[0]) => `<img style="max-width:100%;max-height:170px" src="data:image/png;base64,${png(onBackground(drawLogo(c), "#FFFFFF", 20).svg, 700).toString("base64")}">`;

export const maxDuration = 300;

/** Admin only: runs the logo designer on a site's saved brief without using any of its rounds. */
export async function GET(req: Request) {
  await connection();
  if (!(await getAdmin())) return new Response("Admins only", { status: 401 });
  const slug = new URL(req.url).searchParams.get("site") ?? "";
  const site = await getAdminSite(slug);
  const input = site?.content.logoDesign?.input;
  if (!site || !input) return new Response("That site has no logo brief yet.", { status: 404 });
  const started = Date.now();
  const { configs, reasons } = await designOptions(input, 1);
  const cards = configs
    .map((c, i) => `<figure><b>Option ${i + 1}</b><div class="logo">${pic(c)}</div><figcaption>${(reasons[i] ?? "").replace(/</g, "&lt;")}<br><small>${c.symbol ? `${Math.round(c.symbol.length / 1024)} KB · ` : ""}${c.type} · ${c.style}/${c.face} · ${c.case ?? ""} · ${c.art === "recraft" ? "Recraft symbol" : c.symbol ? "Claude symbol" : c.icon}</small></figcaption></figure>`)
    .join("");
  // ?refine=N also refines option N, to test the refine step.
  const rn = new URL(req.url).searchParams.get("refine");
  let refinedHtml = "";
  if (rn !== null && configs[Number(rn)]) {
    const r = await refineOption(input, configs[Number(rn)]!, "");
    refinedHtml = r
      ? `<h2>Refined versions of option ${Number(rn) + 1}</h2><main>${r.configs.map((c, i) => `<figure><div class="logo">${pic(c)}</div><figcaption>${(r.reasons[i] ?? "").replace(/</g, "&lt;")}</figcaption></figure>`).join("")}</main>`
      : "<p>Refine failed.</p>";
  }
  return new Response(
    `<!doctype html><meta charset="utf-8"><title>Logo test: ${site.business.name}</title><style>body{font-family:system-ui;background:#eef2f7;margin:24px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{background:#fff;border-radius:16px;margin:0;padding:20px}.logo{height:200px;display:flex;align-items:center;justify-content:center}figcaption{color:#334;font-size:14px}</style><h1>${site.business.name}: test run (${Math.round((Date.now() - started) / 1000)}s, no rounds used)</h1><main>${cards}</main>${refinedHtml}`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}
