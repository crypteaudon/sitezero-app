import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { esc, h1, layout, p, sendEmail } from "./email";
import { db } from "./sites";

/**
 * Optional dashboard passwords. One per owner email (covers every site that email owns).
 * Stored as scrypt hashes; five wrong guesses lock the email for 15 minutes. The emailed
 * sign-in link always still works, and doubles as "forgot password".
 */
const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const LEN = 32;
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

const COMMON = new Set(
  "password password1 password123 12345678 123456789 1234567890 qwerty123 qwertyuiop iloveyou sunshine1 letmein1 welcome1 football baseball abc12345 11111111 00000000 passw0rd admin123 sitezero"
    .split(" "),
);

async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, LEN);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

async function matches(pw: string, stored: string): Promise<boolean> {
  const [kind, salt, key] = stored.split("$");
  if (kind !== "scrypt" || !salt || !key) return false;
  const want = Buffer.from(key, "base64url");
  const got = await scrypt(pw, Buffer.from(salt, "base64url"), want.length);
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Why a password isn't allowed, or null when it's fine. */
export function passwordProblem(pw: string, email?: string | null): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (pw.length > 200) return "That's too long. Use 200 characters or fewer.";
  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(pw)) return "That password is too easy to guess. Try a short phrase you'll remember.";
  if (email && lower === email.toLowerCase()) return "Don't use your email address as your password.";
  return null;
}

export async function hasPassword(email: string | null | undefined): Promise<boolean> {
  if (!email) return false;
  const { data } = await db().from("owner_passwords").select("email").eq("email", email.toLowerCase()).maybeSingle();
  return Boolean(data);
}

/** Sets (or changes) the password for an owner email and emails them that it changed. */
export async function setOwnerPassword(email: string, pw: string, business?: string): Promise<void> {
  const e = email.toLowerCase();
  const existed = await hasPassword(e);
  const { error } = await db()
    .from("owner_passwords")
    .upsert({ email: e, hash: await hashPassword(pw), failed_count: 0, locked_until: null, updated_at: new Date().toISOString() });
  if (error) throw new Error(`save password: ${error.message}`);
  const what = existed ? "changed" : "created";
  await sendEmail({
    to: e,
    tags: ["sitezero-customer"],
    subject: `Your SiteZero password was ${what}`,
    html: layout({
      preheader: `A password was ${what} for your SiteZero dashboard.`,
      body:
        h1(`Your password was ${what}`) +
        p(`A password was just ${what} for your SiteZero dashboard${business ? ` (${esc(business)})` : ""}. You can now sign in at <a href="https://mysitezero.com/login">mysitezero.com/login</a> with your email and password, or with an emailed link.`) +
        p(`<strong>Wasn't you?</strong> Sign in with an emailed link at mysitezero.com/login and set a new password, then reply to this email so we can look into it.`),
    }),
    text: `A password was just ${what} for your SiteZero dashboard. Sign in at https://mysitezero.com/login.\n\nWasn't you? Sign in with an emailed link and set a new password, then reply to this email.`,
  });
}

export type PasswordCheck = "ok" | "wrong" | "locked";

/** Checks a password. Counts failures and locks the email after too many. */
export async function checkOwnerPassword(email: string, pw: string): Promise<PasswordCheck> {
  const e = email.toLowerCase();
  const { data } = await db().from("owner_passwords").select("hash,failed_count,locked_until").eq("email", e).maybeSingle();
  if (!data) {
    // Same work as a real check, so timing doesn't reveal which emails have passwords.
    await scrypt(pw, randomBytes(16), LEN);
    return "wrong";
  }
  if (data.locked_until && new Date(data.locked_until).getTime() > Date.now()) return "locked";
  if (await matches(pw, data.hash)) {
    if (data.failed_count) await db().from("owner_passwords").update({ failed_count: 0, locked_until: null }).eq("email", e);
    return "ok";
  }
  const fails = (data.failed_count ?? 0) + 1;
  const lock = fails >= MAX_FAILS;
  await db()
    .from("owner_passwords")
    .update({ failed_count: lock ? 0 : fails, locked_until: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null })
    .eq("email", e);
  return lock ? "locked" : "wrong";
}
