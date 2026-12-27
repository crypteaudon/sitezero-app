import { isIndexable } from "@/lib/features";
import { resolveSite } from "@/lib/sites";
import { buildModel } from "@/templates/shared/model";

// Each live customer site's llms.txt (llmstxt.org): a short plain-text summary that AI search
// tools like ChatGPT and Perplexity can read. Only from facts already shown on the site.
export async function GET(_req: Request, ctx: RouteContext<"/s/[site]/llms.txt">) {
  const site = await resolveSite((await ctx.params).site);
  if (!site || !isIndexable(site)) return new Response("Not found", { status: 404 });
  const m = buildModel(site);
  const lines: string[] = [`# ${m.name}`, ""];
  const summary = [m.industryLabel, m.cityLine ? `in ${m.cityLine}` : ""].filter(Boolean).join(" ");
  lines.push(`> ${summary}.${m.subheadline ? ` ${m.subheadline}` : ""}`, "");
  if (m.about) lines.push(m.about, "");
  const facts = [
    m.phone && `Phone: ${m.phone}`,
    m.address && `Address: ${m.address}`,
    m.areas.length > 0 && `Service area: ${m.areas.join(", ")}`,
    m.rating && m.reviewCount && !m.reviewsAreSamples && `Google rating: ${m.rating.toFixed(1)} from ${m.reviewCount} reviews`,
    m.hours.length > 0 && `Hours: ${m.hours.map((h) => `${h.day} ${h.time}`.trim()).join("; ")}`,
  ].filter(Boolean) as string[];
  if (facts.length) lines.push("## Contact", "", ...facts.map((f) => `- ${f}`), "");
  if (m.services.length) {
    lines.push("## Services", "");
    for (const s of m.services) lines.push(s.href ? `- [${s.title}](${s.href}): ${s.description}` : `- ${s.title}: ${s.description}`);
    lines.push("");
  }
  if (m.faqs.length) {
    lines.push("## Common questions", "");
    for (const f of m.faqs) lines.push(`- ${f.q} ${f.a}`);
    lines.push("");
  }
  lines.push(`Website: ${m.url}`);
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
