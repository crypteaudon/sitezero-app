import "server-only";
import { button, esc, h1, layout, p, sendEmail } from "./email";
import { db } from "./sites";
import { signToken, verifyToken } from "./session";
import { APP_ORIGIN } from "./urls";

/**
 * Customer sign-in: the owner types the email they bought with, and each of their sites gets a
 * one-time link (30 minutes) that opens its dashboard. No passwords. The reply never says
 * whether an email is on file, so the form can't be used to find out who our customers are.
 */
const MINUTES = 30;

export interface OwnerSite {
  id: string;
  slug: string;
  name: string;
}

/** Sites this email owns (claimed, not demos or unclaimed previews). */
export async function sitesFor(email: string): Promise<OwnerSite[]> {
  // ilike for case-insensitive match; escape its wildcards so the email matches literally.
  const pattern = email.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data, error } = await db()
    .from("sites")
    .select("id,slug,business,status,source")
    .ilike("owner_email", pattern)
    .in("status", ["active", "cancelled"])
    .neq("source", "demo")
    .limit(10);
  if (error) {
    console.error("owner login lookup failed:", error.message);
    return [];
  }
  return (data ?? []).map((r) => ({ id: r.id as string, slug: r.slug as string, name: ((r.business as { name?: string } | null)?.name ?? r.slug) as string }));
}

export function ownerLinkToken(siteId: string): string {
  return signToken({ p: "owner-link", siteId, exp: Math.floor(Date.now() / 1000) + MINUTES * 60 });
}

export function readOwnerLinkToken(token: string | undefined): string | null {
  return verifyToken<{ p: string; exp: number; siteId: string }>(token, "owner-link")?.siteId ?? null;
}

/** Emails sign-in links if the address owns a site. Returns how many sites it found (for logs only). */
export async function sendOwnerLinks(email: string): Promise<number> {
  const sites = await sitesFor(email);
  if (!sites.length) return 0;
  const links = sites.map((s) => ({ ...s, url: `${APP_ORIGIN}/login/auth?t=${encodeURIComponent(ownerLinkToken(s.id))}` }));
  const one = links.length === 1;
  const body =
    h1("Sign in to SiteZero") +
    p(`This link works for ${MINUTES} minutes and signs you in on this device for 30 days.`) +
    links.map((l) => (one ? button("Open my dashboard", l.url) : p(`<strong>${esc(l.name)}</strong>`) + button(`Open ${l.name}`, l.url))).join("") +
    p(`<span style="color:#64748B;font-size:13px;">Didn't ask for this? Ignore this email. Nobody can sign in without the link.</span>`);
  await sendEmail({
    to: email,
    tags: ["sitezero-customer"],
    subject: "Your SiteZero sign-in link",
    html: layout({ preheader: `Sign in to your SiteZero dashboard. The link works for ${MINUTES} minutes.`, body }),
    text: `Sign in to SiteZero (links work for ${MINUTES} minutes):\n\n${links.map((l) => `${l.name}: ${l.url}`).join("\n")}\n\nDidn't ask for this? Ignore this email.`,
  });
  return links.length;
}

/** Short-lived proof that this browser just signed in with a password, while it picks a site. */
export const PICK_COOKIE = "sz_pick";
export function pickToken(email: string): string {
  return signToken({ p: "owner-pick", email: email.toLowerCase(), exp: Math.floor(Date.now() / 1000) + 10 * 60 });
}
export function readPickToken(token: string | undefined): string | null {
  return verifyToken<{ p: string; exp: number; email: string }>(token, "owner-pick")?.email ?? null;
}
