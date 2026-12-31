import "server-only";
import { png } from "./render";

/** An image block for Claude, or null. */
type ImageBlock = { type: "image"; source: { type: "base64"; media_type: string; data: string } };

const UA = { "user-agent": "Mozilla/5.0 (compatible; SiteZeroBot/1.0; +https://mysitezero.com)" };

/** Downloads an image (PNG, JPEG, WebP, GIF or SVG) and returns it ready for Claude. Null if it isn't one. */
export async function imageBlock(url: string): Promise<ImageBlock | null> {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0]!.trim();
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4_500_000) return null;
    if (type === "image/svg+xml" || /\.svg(\?|$)/i.test(url)) {
      const out = png(buf.toString("utf8"), 600);
      return { type: "image", source: { type: "base64", media_type: "image/png", data: out.toString("base64") } };
    }
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(type)) return null;
    return { type: "image", source: { type: "base64", media_type: type, data: buf.toString("base64") } };
  } catch {
    return null;
  }
}

/** Finds a business's logo from a link: the link itself if it's an image, else the logo on that web page. */
export async function logoFromLink(url: string): Promise<ImageBlock | null> {
  const direct = /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(url) ? await imageBlock(url) : null;
  if (direct) return direct;
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return null;
    const html = (await res.text()).slice(0, 400_000);
    const base = new URL(res.url || url);
    const cands: string[] = [];
    for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0];
      if (!/logo/i.test(tag)) continue;
      const src = tag.match(/\s(?:data-src|src)=["']([^"']+)["']/i)?.[1];
      if (src && !src.startsWith("data:")) cands.push(src);
    }
    const og = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
    if (og) cands.push(og);
    for (const c of cands.slice(0, 3)) {
      const img = await imageBlock(new URL(c, base).toString());
      if (img) return img;
    }
  } catch {
    /* a page we can't read */
  }
  return null;
}
