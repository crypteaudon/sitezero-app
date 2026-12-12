import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// Fetches pages and images from a business's own website. The URLs come from Google and
// from the pages themselves, so every hop is checked: public http(s) hosts only, no
// private or internal addresses, a few redirects at most, and size and time limits.

function v4ToInt(ip: string): number {
  return ip.split(".").reduce((a, o) => (a << 8) + Number(o), 0) >>> 0;
}

// Private, loopback, link-local, carrier-grade NAT, benchmark, multicast and reserved ranges.
const V4_RANGES: [number, number][] = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
].map(([base, bits]) => [v4ToInt(base as string), bits as number]);

export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const n = v4ToInt(ip);
    return V4_RANGES.some(([base, bits]) => (n >>> (32 - bits)) === (base >>> (32 - bits)));
  }
  const a = ip.toLowerCase();
  if (a === "::" || a === "::1") return true;
  if (a.startsWith("::ffff:")) return isPrivateAddress(a.slice(7));
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(a);
}

async function assertPublicUrl(raw: string): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("unsupported protocol");
  if (url.username || url.password) throw new Error("credentials in URL");
  if (url.port && url.port !== "80" && url.port !== "443") throw new Error("unusual port");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".")) {
    throw new Error("host not allowed");
  }
  const addrs = await lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateAddress(a.address))) throw new Error("host resolves to a private address");
  return url;
}

export interface FetchedResource {
  url: string;
  contentType: string;
  body: Uint8Array;
}

/**
 * GETs a public URL, following up to 3 redirects, and reads at most maxBytes.
 * Returns null on any failure; callers treat a missing page as "nothing found".
 */
export async function safeFetch(raw: string, { maxBytes = 1_000_000, timeoutMs = 7000, accept = "text/html,*/*;q=0.8" } = {}): Promise<FetchedResource | null> {
  try {
    let current = raw;
    for (let hop = 0; hop < 4; hop++) {
      const url = await assertPublicUrl(current);
      const res = await fetch(url, {
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; SiteZeroBot/1.0; +https://mysitezero.com)", Accept: accept },
      });
      if (res.status >= 300 && res.status < 400) {
        const next = res.headers.get("location");
        await res.body?.cancel();
        if (!next) return null;
        current = new URL(next, url).toString();
        continue;
      }
      if (!res.ok || !res.body) {
        await res.body?.cancel();
        return null;
      }
      const declared = Number(res.headers.get("content-length") ?? 0);
      if (declared > maxBytes) {
        await res.body.cancel();
        return null;
      }
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
      const body = new Uint8Array(Math.min(size, maxBytes));
      let off = 0;
      for (const c of chunks) {
        body.set(c.subarray(0, body.length - off), off);
        off += c.byteLength;
        if (off >= body.length) break;
      }
      return { url: url.toString(), contentType: (res.headers.get("content-type") ?? "").toLowerCase(), body };
    }
    return null;
  } catch {
    return null;
  }
}
