import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { config } from "./config";

/**
 * Dashboard sessions: a small signed cookie naming the one site its holder manages. Set by the
 * owner link (/manage/<slug>?t=…) or by the GoHighLevel hand-off when the dashboard opens inside
 * the SiteZero app. Nothing secret is stored in it; the signature stops tampering.
 */
const COOKIE = "sz_session";
const DAYS = 30;

export interface Session {
  siteId: string;
  slug: string;
  via: "owner" | "ghl";
  /** Expiry, seconds since the epoch */
  exp: number;
}

function key(): string {
  if (config.sessionSecret) return config.sessionSecret;
  if (!config.supabaseServiceKey) throw new Error("No session key: set SESSION_SECRET or SUPABASE_SERVICE_ROLE_KEY");
  return createHmac("sha256", config.supabaseServiceKey).update("sitezero-dashboard-session-v1").digest("hex");
}

const mac = (data: string) => createHmac("sha256", key()).update(data).digest("base64url");

export function signSession(s: Session): string {
  const data = Buffer.from(JSON.stringify(s)).toString("base64url");
  return `${data}.${mac(data)}`;
}

export function verifySession(token: string | undefined): Session | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(mac(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const s = JSON.parse(Buffer.from(data, "base64url").toString()) as Session;
    if (typeof s.siteId !== "string" || typeof s.slug !== "string" || !(s.exp > Date.now() / 1000)) return null;
    return s;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  // Checking the expiry reads the clock: tell Next.js this happens per request, not in a prerender.
  await io();
  return verifySession(token);
}

/**
 * Starts a session. Only in a Route Handler or Server Action. Inside the SiteZero app the
 * dashboard runs in an iframe, so that cookie is cross-site: SameSite=None and Partitioned
 * (kept per top-level site, which browsers allow for embedded apps).
 */
export async function startSession(site: { id: string; slug: string }, via: Session["via"]): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + DAYS * 86400;
  const embedded = via === "ghl";
  (await cookies()).set(COOKIE, signSession({ siteId: site.id, slug: site.slug, via, exp }), {
    httpOnly: true,
    secure: true,
    sameSite: embedded ? "none" : "lax",
    partitioned: embedded || undefined,
    path: "/",
    maxAge: DAYS * 86400,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** A signed, expiring token for other purposes (admin sign-in). `p` names the purpose. */
export function signToken(payload: { p: string; exp: number } & Record<string, unknown>): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${mac(data)}`;
}

export function verifyToken<T extends { p: string; exp: number }>(token: string | undefined, purpose: string): T | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(mac(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const t = JSON.parse(Buffer.from(data, "base64url").toString()) as T;
    return t.p === purpose && t.exp > Date.now() / 1000 ? t : null;
  } catch {
    return null;
  }
}
