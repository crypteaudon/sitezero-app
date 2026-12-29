import "server-only";
import { db } from "./sites";

/**
 * OAuth for the SiteZero Marketplace app, installed on the agency. The agency (Company) token
 * lets the app get a token for any customer sub-account the app is installed on, so it can act
 * inside it (today: reply to an owner's photo texts).
 *
 * Env: GHL_CLIENT_ID, GHL_CLIENT_SECRET (Marketplace app → Advanced settings → Auth).
 * Tokens live in the ghl_oauth table (service role only).
 */
const API = "https://services.leadconnectorhq.com";

export const hasGhlOauth = () => Boolean(process.env.GHL_CLIENT_ID && process.env.GHL_CLIENT_SECRET);

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  userType?: string;
  companyId?: string;
  locationId?: string;
  scope?: string;
}

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ client_id: process.env.GHL_CLIENT_ID ?? "", client_secret: process.env.GHL_CLIENT_SECRET ?? "", ...params }),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GHL token request failed (${res.status}): ${text.slice(0, 200)}`);
  return JSON.parse(text) as TokenResponse;
}

async function save(t: TokenResponse, companyId: string): Promise<void> {
  if (!t.refresh_token) throw new Error("GHL returned no refresh token");
  const { error } = await db()
    .from("ghl_oauth")
    .upsert({
      company_id: companyId,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: new Date(Date.now() + (t.expires_in - 300) * 1000).toISOString(),
      scope: t.scope ?? null,
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(`Saving GHL token failed: ${error.message}`);
}

/** Install callback: trade the code for the agency token and store it. Returns the company ID. */
export async function exchangeCode(code: string, redirectUri: string): Promise<{ companyId: string; userType?: string }> {
  const t = await tokenRequest({ grant_type: "authorization_code", code, user_type: "Company", redirect_uri: redirectUri });
  if (!t.companyId) throw new Error(`Install wasn't for an agency (userType ${t.userType ?? "unknown"})`);
  await save(t, t.companyId);
  return { companyId: t.companyId, userType: t.userType };
}

/** A valid agency token, refreshed when it's about to expire. */
export async function companyToken(): Promise<{ token: string; companyId: string } | null> {
  if (!hasGhlOauth()) return null;
  const { data } = await db().from("ghl_oauth").select("company_id,access_token,refresh_token,expires_at").order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  if (new Date(data.expires_at).getTime() > Date.now()) return { token: data.access_token, companyId: data.company_id };
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: data.refresh_token, user_type: "Company" });
  await save(t, data.company_id);
  return { token: t.access_token, companyId: data.company_id };
}

const locationCache = new Map<string, { token: string; until: number }>();

/** A token for one customer sub-account, or null when the app isn't connected yet. */
export async function locationToken(locationId: string): Promise<string | null> {
  const cached = locationCache.get(locationId);
  if (cached && cached.until > Date.now()) return cached.token;
  if (!hasGhlOauth()) return null;
  const company = await companyToken();
  if (!company) return null;
  const res = await fetch(`${API}/oauth/locationToken`, {
    method: "POST",
    headers: { Authorization: `Bearer ${company.token}`, Version: "2021-07-28", "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ companyId: company.companyId, locationId }),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GHL location token failed (${res.status}): ${text.slice(0, 200)}`);
  const t = JSON.parse(text) as TokenResponse;
  locationCache.set(locationId, { token: t.access_token, until: Date.now() + (t.expires_in - 300) * 1000 });
  return t.access_token;
}

/** Sends a text inside a customer's sub-account, to one of its contacts. */
export async function sendSms(locationId: string, contactId: string, message: string): Promise<boolean> {
  const token = await locationToken(locationId);
  if (!token) return false;
  const res = await fetch(`${API}/conversations/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Version: "2021-07-28", "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ type: "SMS", contactId, message }),
  });
  if (!res.ok) console.error("GHL sms failed:", res.status, (await res.text()).slice(0, 200));
  return res.ok;
}
