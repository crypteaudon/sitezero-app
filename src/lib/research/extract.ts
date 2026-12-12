// Plain HTML helpers for reading small-business websites. No DOM: small sites are simple
// enough that tag-level parsing finds what we need, and nothing here executes page code.

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"',
  ndash: "-", mdash: "-", hellip: "...", copy: "(c)", reg: "(R)", trade: "(TM)", bull: "-", middot: "-",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Attribute value from a single tag string, e.g. attr('<img src="a.png">', "src"). */
export function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  const v = m ? (m[1] ?? m[2] ?? m[3]) : undefined;
  return v === undefined ? undefined : decodeEntities(v).trim();
}

const absolute = (href: string | undefined, base: string): string | undefined => {
  if (!href || href.startsWith("data:") || href.startsWith("javascript:")) return undefined;
  try {
    return new URL(href, base).toString();
  } catch {
    return undefined;
  }
};

/** Visible text with headings and list items kept on their own lines. */
export function htmlToText(html: string): string {
  const text = html
    .replace(/<head\b[\s\S]*?<\/head>/i, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe|form|select)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<h([1-4])\b[^>]*>/gi, "\n## ")
    .replace(/<\/h[1-4]>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n- ")
    .replace(/<(br|p|div|section|article|header|footer|tr|td|ul|ol|nav|main)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const seen = new Set<string>();
  return decodeEntities(text)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 1 && l !== "-" && l !== "##")
    .filter((l) => {
      // Menus and footers repeat; keep the first copy of each line.
      const key = l.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join("\n");
}

export function pageTitle(html: string): string | undefined {
  const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
  return t ? decodeEntities(t).replace(/\s+/g, " ").trim() : undefined;
}

export function metaContent(html: string, key: string): string | undefined {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const k = attr(tag, "property") ?? attr(tag, "name");
    if (k?.toLowerCase() === key) return attr(tag, "content");
  }
  return undefined;
}

/** Up to `max` internal pages likely to describe the business: about, services, areas. */
export function findSubpages(html: string, base: string, max = 2): string[] {
  const host = new URL(base).hostname.replace(/^www\./, "");
  const scored: { url: string; score: number }[] = [];
  for (const tag of html.match(/<a\b[^>]*>/gi) ?? []) {
    const url = absolute(attr(tag, "href"), base);
    if (!url) continue;
    const u = new URL(url);
    if (u.hostname.replace(/^www\./, "") !== host || u.pathname === "/" || /\.(pdf|jpe?g|png|gif|webp|zip|docx?)$/i.test(u.pathname)) continue;
    const path = u.pathname.toLowerCase();
    const score = /about|who-we-are|our-story|our-company/.test(path) ? 3 : /services?|what-we-do/.test(path) ? 2 : /service-areas?|areas|locations?|cities/.test(path) ? 1 : 0;
    if (score) scored.push({ url: `${u.origin}${u.pathname}`, score });
  }
  const unique = new Map<string, number>();
  for (const s of scored) unique.set(s.url, Math.max(unique.get(s.url) ?? 0, s.score));
  // One page of each kind first (about, then services, then areas), then fill up.
  const ranked = [...unique].sort((a, b) => b[1] - a[1]);
  const picked: string[] = [];
  const kinds = new Set<number>();
  for (const [url, score] of ranked) {
    if (picked.length < max && !kinds.has(score)) {
      kinds.add(score);
      picked.push(url);
    }
  }
  for (const [url] of ranked) if (picked.length < max && !picked.includes(url)) picked.push(url);
  return picked;
}

export interface LogoCandidate {
  url: string;
  score: number;
  /** Square app icons need the business name beside them; real logos usually include it */
  icon: boolean;
}

/** Possible logos, best first. */
export function findLogoCandidates(html: string, base: string, businessName: string): LogoCandidate[] {
  const out: LogoCandidate[] = [];
  const add = (href: string | undefined, score: number, icon = false) => {
    const url = absolute(href, base);
    if (url) out.push({ url, score, icon });
  };

  // schema.org Organization / LocalBusiness logo
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    for (const hit of m[1].matchAll(/"logo"\s*:\s*(?:"([^"]+)"|\{[^}]*?"url"\s*:\s*"([^"]+)")/g)) add(hit[1] ?? hit[2], 6);
  }

  // <img> tags that call themselves a logo. Earlier in the page (the header) is better.
  const nameWord = businessName.toLowerCase().split(/\s+/)[0]?.replace(/[^a-z0-9]/g, "");
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)];
  imgs.forEach((m, i) => {
    const tag = m[0];
    const hay = [attr(tag, "class"), attr(tag, "id"), attr(tag, "alt"), attr(tag, "src")].join(" ").toLowerCase();
    const src = attr(tag, "src") ?? attr(tag, "data-src") ?? attr(tag, "data-lazy-src") ?? attr(tag, "srcset")?.split(/\s+/)[0];
    let score = 0;
    if (/logo/.test(hay)) score += 4;
    else if (nameWord && nameWord.length > 3 && (attr(tag, "alt") ?? "").toLowerCase().includes(nameWord) && i < 3) score += 2;
    if (!score) return;
    if ((m.index ?? 0) < html.length * 0.25) score += 1.5;
    // Trust badges and partner marks are other companies' logos.
    if (/partner|badge|bbb|angi|homeadvisor|google|yelp|facebook|award|certif|accredit|member/.test(hay)) return;
    add(src, score);
  });

  // Header area elements with a logo class wrapping an <img>
  for (const m of html.matchAll(/<(?:a|div|span)\b[^>]*class\s*=\s*["'][^"']*logo[^"']*["'][^>]*>\s*(?:<[^>]+>\s*)?(<img\b[^>]*>)/gi)) {
    add(attr(m[1], "src") ?? attr(m[1], "data-src"), 5);
  }

  const ogImage = metaContent(html, "og:image");
  if (ogImage && /logo/i.test(ogImage)) add(ogImage, 3);

  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = (attr(tag, "rel") ?? "").toLowerCase();
    if (rel.includes("apple-touch-icon")) add(attr(tag, "href"), 1.5, true);
  }

  const best = new Map<string, LogoCandidate>();
  for (const c of out) if (c.score > 0 && (!best.has(c.url) || best.get(c.url)!.score < c.score)) best.set(c.url, c);
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 5);
}

/** Pixel size of PNG, GIF, JPEG, WebP or SVG bytes, if it can be read. */
export function imageSize(bytes: Uint8Array, contentType: string): { w: number; h: number } | null {
  const b = bytes;
  const u16be = (o: number) => (b[o] << 8) | b[o + 1];
  const u32be = (o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
  if (b[0] === 0x89 && b[1] === 0x50) return { w: u32be(16), h: u32be(20) };
  if (b[0] === 0x47 && b[1] === 0x49) return { w: b[6] | (b[7] << 8), h: b[8] | (b[9] << 8) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let o = 2;
    while (o + 9 < b.length) {
      if (b[o] !== 0xff) return null;
      const marker = b[o + 1];
      const len = u16be(o + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { w: u16be(o + 7), h: u16be(o + 5) };
      o += 2 + len;
    }
    return null;
  }
  if (b[0] === 0x52 && b[8] === 0x57 && b[12] === 0x56) {
    const kind = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (kind === "VP8X") return { w: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), h: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    if (kind === "VP8L") {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (kind === "VP8 ") return { w: (b[26] | (b[27] << 8)) & 0x3fff, h: (b[28] | (b[29] << 8)) & 0x3fff };
    return null;
  }
  if (contentType.includes("svg")) {
    const head = new TextDecoder().decode(b.subarray(0, 4000));
    const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(head);
    if (vb) return { w: Number(vb[1]), h: Number(vb[2]) };
    const w = /\swidth\s*=\s*["']([\d.]+)/i.exec(head);
    const h = /\sheight\s*=\s*["']([\d.]+)/i.exec(head);
    if (w && h) return { w: Number(w[1]), h: Number(h[1]) };
  }
  return null;
}
