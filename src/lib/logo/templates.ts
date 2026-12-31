import "server-only";
import { ICONS, type IconId } from "./icons";
import { drawLogo, facesFor, measure, capHeight, text, type Drawn } from "./draw";
import { tint, type BrandSource } from "./brand";
import type { LogoConfig } from "./types";

/** Ready-to-use templates and the do/don't examples, all as SVG drawn from the logo. */
export const TEMPLATES = [
  { id: "profile", name: "Social profile image", size: "1080 × 1080", w: 1080, h: 1080, note: "Facebook, Instagram, Google and Nextdoor profile photo. Safe inside a circle crop." },
  { id: "cover", name: "Social cover photo", size: "1640 × 624", w: 1640, h: 624, note: "Facebook cover. Text sits in the middle so phones don't crop it." },
  { id: "card-front", name: "Business card, front", size: "3.5 × 2 in (1050 × 600 at 300 dpi)", w: 1050, h: 600, note: "Ask your printer for a 1/8 inch bleed; colors run to the edge." },
  { id: "card-back", name: "Business card, back", size: "3.5 × 2 in (1050 × 600 at 300 dpi)", w: 1050, h: 600, note: "Your contact details." },
  { id: "letterhead", name: "Letterhead", size: "8.5 × 11 in (2550 × 3300 at 300 dpi)", w: 2550, h: 3300, note: "For estimates, invoices and letters. Place it behind your text in Word or Google Docs." },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];

const inner = (d: Drawn) => d.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
/** Places a drawn logo, scaled to fit a box (centered). */
function place(d: Drawn, x: number, y: number, w: number, h: number, align: "center" | "left" = "center"): string {
  const k = Math.min(w / d.width, h / d.height);
  const ox = align === "center" ? x + (w - d.width * k) / 2 : x;
  const oy = y + (h - d.height * k) / 2;
  return `<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${k.toFixed(4)})">${inner(d)}</g>`;
}
const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

/** One line of text as outlines, shrunk to fit maxWidth. Returns path markup. */
function line(fontId: string, s: string, x: number, y: number, size: number, fill: string, opts: { align?: "left" | "center" | "right"; maxWidth?: number; tracking?: number } = {}): string {
  const tracking = opts.tracking ?? 0;
  let sz = size;
  while (opts.maxWidth && measure(fontId, s, sz, tracking) > opts.maxWidth && sz > 8) sz -= 1;
  const w = measure(fontId, s, sz, tracking);
  const sx = opts.align === "center" ? x - w / 2 : opts.align === "right" ? x - w : x;
  return `<path d="${text(fontId, s, sx, y, sz, tracking).d}" fill="${fill}"/>`;
}
function iconAt(id: IconId, x: number, y: number, s: number, color: string, stroke = 2) {
  return `<path d="${ICONS[id]}" transform="translate(${x} ${y}) scale(${s / 24})" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const displayUrl = (u?: string) => (u ? u.replace(/^https?:\/\//, "").replace(/\/$/, "") : "");

export function templateSvg(src: BrandSource, id: TemplateId): string {
  const c = src.config;
  const [nameFont, smallFont] = facesFor(c);
  const body = c.style === "classic" ? "archivo-500" : smallFont;
  const tagline = src.voice.taglines[0] ?? "";
  const web = displayUrl(src.website);
  switch (id) {
    case "profile": {
      const W = 1080;
      const iconCfg: LogoConfig = { ...c, shape: "circle" };
      const mark = drawLogo(iconCfg, "icon");
      return svg(W, W, `<rect width="${W}" height="${W}" fill="${tint(c.primary, 0.9)}"/>` + place(mark, 190, 190, 700, 700));
    }
    case "cover": {
      const W = 1640, H = 624;
      const dark = drawLogo(c.type === "wordmark" || c.type === "emblem" ? c : { ...c, layout: "inline" }, "dark");
      let out = `<rect width="${W}" height="${H}" fill="${c.ink}"/><rect y="${H - 18}" width="${W}" height="18" fill="${c.accent}"/>`;
      out += `<circle cx="${W - 120}" cy="80" r="260" fill="${c.primary}" opacity="0.35"/>`;
      out += place(dark, 360, 150, 920, 210);
      if (tagline) out += line(body, tagline, W / 2, 440, 46, "#FFFFFF", { align: "center", maxWidth: 900 });
      const contact = [src.phone, web].filter(Boolean).join("   |   ");
      if (contact) out += line(smallFont, contact.toUpperCase(), W / 2, 512, 26, c.accent, { align: "center", maxWidth: 900, tracking: 0.12 });
      return svg(W, H, out);
    }
    case "card-front": {
      const W = 1050, H = 600;
      return svg(W, H, `<rect width="${W}" height="${H}" fill="#FFFFFF"/>` + place(drawLogo(c), 125, 140, 800, 280) + `<rect y="${H - 26}" width="${W}" height="26" fill="${c.primary}"/><rect y="${H - 26}" width="${W * 0.28}" height="26" fill="${c.accent}"/>`);
    }
    case "card-back": {
      const W = 1050, H = 600;
      let out = `<rect width="${W}" height="${H}" fill="${c.primary}"/>`;
      let y = 150;
      const who = src.contactName ?? src.name;
      out += line(nameFont, who, 80, y, 58, "#FFFFFF", { maxWidth: 640 });
      y += 52;
      const role = src.contactName ? (src.contactTitle ?? "Owner") : src.trade;
      out += line(smallFont, role.toUpperCase(), 80, y, 24, c.accent === c.primary ? "#FFFFFF" : tint(c.accent, 0.1), { maxWidth: 640, tracking: 0.14 });
      y += 80;
      const rows: [IconId, string][] = [];
      if (src.phone) rows.push(["check", src.phone]);
      if (src.email) rows.push(["check", src.email]);
      if (web) rows.push(["house", web]);
      if (src.city && !src.address) rows.push(["shield", src.city]);
      if (src.address) rows.push(["shield", src.address]);
      for (const [, v] of rows.slice(0, 4)) {
        out += `<rect x="80" y="${y - 22}" width="10" height="10" rx="2" fill="${c.accent}"/>`;
        out += line(body, v, 108, y - 8, 30, "#FFFFFF", { maxWidth: 820 });
        y += 58;
      }
      out += place(drawLogo({ ...c }, "icon"), W - 230, 70, 150, 150);
      return svg(W, H, out);
    }
    case "letterhead": {
      const W = 2550, H = 3300;
      let out = `<rect width="${W}" height="${H}" fill="#FFFFFF"/>`;
      out += place(drawLogo(c.type === "emblem" ? c : { ...c, layout: "inline" }), 200, 170, 900, 280, "left");
      const contact = [src.phone, src.email, web, src.address ?? src.city].filter(Boolean) as string[];
      let y = 250;
      for (const v of contact) {
        out += line(body, v, W - 200, y, 44, c.ink, { align: "right", maxWidth: 1100 });
        y += 66;
      }
      out += `<rect x="200" y="520" width="${W - 400}" height="6" fill="${c.primary}"/><rect x="200" y="520" width="400" height="6" fill="${c.accent}"/>`;
      out += `<rect y="${H - 160}" width="${W}" height="160" fill="${tint(c.primary, 0.92)}"/>`;
      out += line(smallFont, (tagline || src.name).toUpperCase(), W / 2, H - 70, 36, c.primary, { align: "center", maxWidth: W - 400, tracking: 0.16 });
      return svg(W, H, out);
    }
  }
}

/** HTML email signature (logo as a hosted PNG). */
export function signatureHtml(src: BrandSource, logoPngUrl: string): string {
  const c = src.config;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const head = src.contactName ? `<strong style="font-size:15px;color:${c.ink}">${esc(src.contactName)}</strong><br><span style="color:#555">${esc(src.contactTitle ?? "Owner")}, ${esc(src.name)}</span>` : `<strong style="font-size:15px;color:${c.ink}">${esc(src.name)}</strong>`;
  const phoneHref = src.phone ? `tel:${src.phone.replace(/[^\d+]/g, "")}` : "";
  const lines = [
    src.phone ? `<a href="${phoneHref}" style="color:${c.primary};text-decoration:none">${esc(src.phone)}</a>` : "",
    src.website ? `<a href="${esc(src.website)}" style="color:${c.primary};text-decoration:none">${esc(displayUrl(src.website))}</a>` : "",
  ].filter(Boolean).join(` <span style="color:#bbb">|</span> `);
  return `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#333"><tr><td style="padding-right:14px;border-right:3px solid ${c.accent};vertical-align:middle"><img src="${esc(logoPngUrl)}" alt="${esc(src.name)}" height="64" style="display:block;height:64px;width:auto;border:0"></td><td style="padding-left:14px;vertical-align:middle">${head}<br>${lines}</td></tr></table>`;
}

/** Small pictures of each "don't", made from the real logo. */
export function dontSvg(c: LogoConfig, id: string): string {
  const d = drawLogo(c);
  const W = 480, H = 270;
  const fit = (bodyTransform: string) => {
    const k = Math.min((W - 80) / d.width, (H - 80) / d.height);
    const ox = (W - d.width * k) / 2, oy = (H - d.height * k) / 2;
    return `<g transform="translate(${ox} ${oy}) scale(${k}) ${bodyTransform}">${inner(d)}</g>`;
  };
  const cx = d.width / 2, cy = d.height / 2;
  switch (id) {
    case "stretch":
      return svg(W, H, `<rect width="${W}" height="${H}" fill="#FFFFFF"/><g transform="translate(${W / 2} ${H / 2}) scale(1.3 0.68) translate(${-W / 2} ${-H / 2})">${place(d, 90, 40, W - 180, H - 80)}</g>`);
    case "recolor": {
      const swapped = drawLogo({ ...c, primary: "#E11D74", accent: "#22C55E", ink: "#7C3AED" });
      return svg(W, H, `<rect width="${W}" height="${H}" fill="#FFFFFF"/>` + place(swapped, 40, 40, W - 80, H - 80));
    }
    case "contrast":
      return svg(W, H, `<rect width="${W}" height="${H}" fill="${tint(c.primary, 0.25)}"/>` + place(drawLogo(c), 40, 40, W - 80, H - 80));
    case "effects":
      return svg(W, H, `<defs><filter id="s" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="10" dy="12" stdDeviation="5" flood-color="#000" flood-opacity="0.55"/></filter></defs><rect width="${W}" height="${H}" fill="#FFFFFF"/><g filter="url(#s)">${place(d, 40, 40, W - 80, H - 80)}</g>`);
    case "rotate":
      return svg(W, H, `<rect width="${W}" height="${H}" fill="#FFFFFF"/>` + fit(`rotate(-14 ${cx} ${cy})`));
    default: {
      // Busy background
      let stripes = "";
      for (let i = -H; i < W; i += 28) stripes += `<path d="M${i} ${H}L${i + H} 0" stroke="${i % 56 === 0 ? c.accent : c.primary}" stroke-width="16" opacity="0.7"/>`;
      return svg(W, H, `<rect width="${W}" height="${H}" fill="${tint(c.accent, 0.4)}"/>${stripes}` + place(d, 40, 40, W - 80, H - 80));
    }
  }
}

/** Clear-space diagram: the logo with a dashed box at one cap-height around it. */
export function clearSpaceSvg(c: LogoConfig): string {
  const d = drawLogo(c);
  const [nameFont] = facesFor(c);
  const unit = capHeight(nameFont, c.type === "wordmark" ? 96 : c.type === "emblem" ? 60 : 80);
  const pad = unit + 30;
  const W = d.width + pad * 2, H = d.height + pad * 2;
  return svg(Math.ceil(W), Math.ceil(H), `<rect width="100%" height="100%" fill="#FFFFFF"/><rect x="${pad - unit}" y="${pad - unit}" width="${d.width + unit * 2}" height="${d.height + unit * 2}" fill="${tint(c.primary, 0.94)}" stroke="${c.primary}" stroke-width="3" stroke-dasharray="14 10"/><g transform="translate(${pad} ${pad})">${inner(d)}</g>`);
}

export function iconSvg(id: IconId, color: string, size = 96): string {
  return svg(size, size, iconAt(id, size * 0.1, size * 0.1, size * 0.8, color));
}
