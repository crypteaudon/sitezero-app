import "server-only";
import { config, hasVercelDomains } from "./config";

/**
 * Connecting a customer's own domain to sitezero-app on Vercel. Without VERCEL_TOKEN the domain
 * is saved and the owner gets the DNS steps; connecting it on Vercel is then done by hand.
 * https://vercel.com/docs/rest-api (projects/domains, domains/config)
 */
const api = (path: string) => `https://api.vercel.com${path}${path.includes("?") ? "&" : "?"}teamId=${encodeURIComponent(config.vercelTeamId)}`;
const headers = () => ({ Authorization: `Bearer ${config.vercelToken}`, "Content-Type": "application/json" });

/** DNS records every customer domain needs (Vercel's standard values). */
export const DNS_RECORDS = [
  { type: "A", name: "@", value: "76.76.21.21" },
  { type: "CNAME", name: "www", value: "cname.vercel-dns.com" },
] as const;

export type DomainState = "connected" | "waiting-dns" | "not-added" | "unknown";

async function addOne(name: string): Promise<boolean> {
  const res = await fetch(api(`/v10/projects/${config.vercelProjectId}/domains`), { method: "POST", headers: headers(), body: JSON.stringify({ name }) });
  if (res.ok) return true;
  const body = (await res.json().catch(() => ({}))) as { error?: { code?: string } };
  // Already on this project counts as added.
  return body.error?.code === "domain_already_in_use" ? false : res.status === 409;
}

/** Adds example.com and www.example.com to the project. False if Vercel refused. */
export async function addDomain(domain: string): Promise<boolean> {
  if (!hasVercelDomains()) return true;
  const apex = await addOne(domain);
  await addOne(`www.${domain}`).catch(() => false);
  return apex;
}

export async function removeDomain(domain: string): Promise<void> {
  if (!hasVercelDomains()) return;
  for (const name of [domain, `www.${domain}`]) {
    await fetch(api(`/v9/projects/${config.vercelProjectId}/domains/${encodeURIComponent(name)}`), { method: "DELETE", headers: headers() }).catch(() => null);
  }
}

/** Whether the domain's DNS points at us yet. */
export async function domainState(domain: string): Promise<DomainState> {
  if (!hasVercelDomains()) return "unknown";
  const res = await fetch(api(`/v6/domains/${encodeURIComponent(domain)}/config`), { headers: headers(), cache: "no-store" }).catch(() => null);
  if (!res?.ok) return res?.status === 404 ? "not-added" : "unknown";
  const body = (await res.json()) as { misconfigured?: boolean };
  return body.misconfigured ? "waiting-dns" : "connected";
}

/** "https://Www.Example.com/path" -> "example.com"; null if it isn't a plausible domain. */
export function normalizeDomain(input: string): string | null {
  const d = input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^www\./, "")
    .replace(/\.$/, "");
  if (d.length > 253 || !/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d)) return null;
  if (/(^|\.)(vercel\.app|sitezero|localhost)$/.test(d)) return null;
  return d;
}
