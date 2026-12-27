import "server-only";
import { config, hasVercelDomains } from "./config";

/**
 * Registering new domains through Vercel's registrar, with the customer as the registrant
 * (legal owner). https://vercel.com/docs/domains/registrar-api
 *
 * Purchases are billed to SiteZero's Vercel team, so we only buy after the customer has paid
 * us the same amount (see domain-purchase.ts).
 */
const BASE = "https://api.vercel.com";
const team = () => (config.vercelTeamId ? `?teamId=${encodeURIComponent(config.vercelTeamId)}` : "");
const headers = () => ({ Authorization: `Bearer ${config.vercelToken}`, "Content-Type": "application/json" });

export interface DomainOffer {
  domain: string;
  /** First-year price in USD */
  price: number;
  renewalPrice: number;
}

export interface RegistrantContact {
  firstName: string;
  lastName: string;
  email: string;
  /** E.164, e.g. +17705550123 */
  phone: string;
  address1: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  companyName?: string;
}

/** Availability and price for exact names. Only available, non-premium names come back. */
export async function searchDomains(domains: string[]): Promise<DomainOffer[]> {
  if (domains.length === 0) return [];
  const res = await fetch(`${BASE}/v1/registrar/domains/search${team()}`, {
    method: "POST",
    headers: hasVercelDomains() ? headers() : { "Content-Type": "application/json" },
    body: JSON.stringify({ domains: domains.slice(0, 200) }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Domain search failed (${res.status})`);
  const data = (await res.json()) as {
    results: { domain: string; available: boolean; years?: number; price?: number; renewalPrice?: number; premium?: boolean }[];
  };
  return data.results
    .filter((r) => r.available === true && !r.premium && typeof r.price === "number" && (r.years ?? 1) === 1)
    .map((r) => ({ domain: r.domain, price: r.price as number, renewalPrice: r.renewalPrice ?? (r.price as number) }));
}

export class RegistrarError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
}

/** Buys one year. Auto-renew stays off: we bill the customer before renewing ourselves. */
export async function buyDomain(domain: string, expectedPrice: number, contact: RegistrantContact): Promise<string> {
  if (!hasVercelDomains()) throw new RegistrarError("Vercel isn't connected (VERCEL_TOKEN)", "not_configured");
  const res = await fetch(`${BASE}/v1/registrar/domains/${encodeURIComponent(domain)}/buy${team()}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ autoRenew: false, years: 1, expectedPrice, contactInformation: contact }),
    signal: AbortSignal.timeout(30_000),
  });
  const body = (await res.json().catch(() => ({}))) as { orderId?: string; code?: string; message?: string };
  if (!res.ok || !body.orderId) throw new RegistrarError(body.message ?? `Purchase failed (${res.status})`, body.code ?? String(res.status));
  return body.orderId;
}
