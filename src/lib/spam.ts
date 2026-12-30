import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { config, hasSupabase } from "./config";
import { db } from "./sites";

/**
 * Spam protection for public forms (contact, chat, audit, website builder). Four checks:
 *  1. Honeypot: a hidden field people never see. Filled in = a bot.
 *  2. Timing: the form records when it appeared. Sent in under 3 seconds = a bot.
 *  3. Content: links in a name or business field, or a message that's mostly links.
 *  4. Rate limit: too many sends from one connection in an hour.
 * Bots get a normal "thanks" reply (so they don't learn what tripped them); nothing is saved.
 * Only a one-way hash of the IP address is stored, never the address itself.
 */

export type SpamForm = "contact" | "chat" | "audit" | "builder" | "lead" | "login";

const LIMITS: Record<SpamForm, number> = { contact: 5, chat: 10, audit: 5, builder: 12, lead: 6, login: 15 };
const MIN_MS = 3000;
const MAX_MS = 24 * 60 * 60 * 1000;
const URL_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|top|info|biz|io|co|site|online|link|click)\b\/?)/gi;

export interface SpamInput {
  form: SpamForm;
  /** Value of the hidden honeypot field. */
  honeypot?: unknown;
  /** Epoch ms when the form appeared, from the hidden timing field. */
  startedAt?: unknown;
  /** Short fields that should never hold a link (name, business). */
  plain?: (string | undefined | null)[];
  /** Free text that may hold a link or two (message). */
  text?: string | null;
}

export type SpamVerdict = { ok: true } | { ok: false; reason: string; /** Show this instead of pretending it sent. */ userMessage?: string };

async function ipHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return createHash("sha256").update(`${ip}|${config.sessionSecret ?? config.supabaseServiceKey ?? "sz"}`).digest("hex").slice(0, 32);
}

const EMAIL_RE = /\S+@\S+\.\S+/g;

function contentReason(i: SpamInput): string | null {
  for (const f of i.plain ?? []) if (f && f.replace(EMAIL_RE, "").match(URL_RE)) return "link in name field";
  const text = (i.text ?? "").replace(EMAIL_RE, " ").trim();
  if (text) {
    const links = text.match(URL_RE)?.length ?? 0;
    if (links > 2) return "too many links";
    const withoutLinks = text.replace(URL_RE, "").replace(/[^a-z]/gi, "");
    if (links > 0 && withoutLinks.length < 25) return "message is mostly a link";
  }
  return null;
}

export async function checkSpam(i: SpamInput): Promise<SpamVerdict> {
  let reason: string | null = null;
  if (typeof i.honeypot === "string" && i.honeypot.trim()) reason = "honeypot";
  if (!reason) {
    const t = Number(i.startedAt);
    const age = Date.now() - t;
    if (!Number.isFinite(t) || t <= 0) reason = "no timing";
    else if (age < MIN_MS) reason = "too fast";
    else if (age > MAX_MS) reason = "stale form";
  }
  if (!reason) reason = contentReason(i);

  if (!hasSupabase()) return reason ? { ok: false, reason } : { ok: true };
  try {
    const hash = await ipHash();
    if (!reason) {
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count } = await db().from("form_hits").select("id", { count: "exact", head: true }).eq("form", i.form).eq("ip_hash", hash).gte("created_at", since);
      if ((count ?? 0) >= LIMITS[i.form]) {
        await db().from("form_hits").insert({ form: i.form, ip_hash: hash, blocked: "rate limit" });
        return { ok: false, reason: "rate limit", userMessage: "That's a lot of requests in a short time. Try again in an hour, or email hello@mysitezero.com." };
      }
    }
    await db().from("form_hits").insert({ form: i.form, ip_hash: hash, blocked: reason });
  } catch (err) {
    console.error("checkSpam:", err);
  }
  if (reason) console.warn(`spam blocked (${i.form}): ${reason}`);
  return reason ? { ok: false, reason } : { ok: true };
}
