"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkSpam } from "@/lib/spam";
import { PICK_COOKIE, pickToken, readPickToken, sendOwnerLinks, sitesFor } from "@/lib/owner-login";
import { checkOwnerPassword } from "@/lib/owner-password";
import { startSession } from "@/lib/session";

export interface LoginState {
  ok: boolean;
  message: string;
  email?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** One form, two buttons: "Sign in" (password) or "Email me a sign-in link". */
export async function requestOwnerSignIn(_prev: LoginState | null, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const mode = form.get("mode") === "link" ? "link" : "password";
  if (!EMAIL.test(email)) return { ok: false, message: "Enter the email address you signed up with.", email };
  if (mode === "password" && !password) return { ok: false, message: "Enter your password, or use the email link instead.", email };

  const spam = await checkSpam({ form: "login", honeypot: form.get("website"), startedAt: form.get("_t") });
  if (!spam.ok) {
    if (spam.userMessage) return { ok: false, message: spam.userMessage, email };
    return mode === "link" ? sentMessage(email) : { ok: false, message: WRONG, email };
  }

  if (mode === "link") {
    await sendOwnerLinks(email);
    return sentMessage(email);
  }

  const result = await checkOwnerPassword(email, password);
  if (result === "locked") return { ok: false, message: "Too many wrong tries. Wait 15 minutes, or use the email link instead.", email };
  if (result !== "ok") return { ok: false, message: WRONG, email };
  const sites = await sitesFor(email);
  if (!sites.length) return { ok: false, message: WRONG, email };
  if (sites.length === 1) {
    await startSession(sites[0], "owner");
    redirect("/dashboard");
  }
  (await cookies()).set(PICK_COOKIE, pickToken(email), { httpOnly: true, secure: true, sameSite: "lax", path: "/login", maxAge: 600 });
  redirect("/login/choose");
}

const WRONG = "That email and password don't match. Try again, or use the email link instead.";
const sentMessage = (email: string): LoginState => ({
  ok: true,
  email,
  message: `If ${email} has a SiteZero website, a sign-in link is on its way. Check your inbox (and spam folder) in a minute. The link works for 30 minutes.`,
});

/** After a password sign-in for an email with several sites: open the one picked. */
export async function chooseSite(form: FormData): Promise<void> {
  const jar = await cookies();
  const email = readPickToken(jar.get(PICK_COOKIE)?.value);
  if (!email) redirect("/login");
  const site = (await sitesFor(email)).find((s) => s.id === String(form.get("site") ?? ""));
  if (!site) redirect("/login");
  jar.delete({ name: PICK_COOKIE, path: "/login" });
  await startSession(site, "owner");
  redirect("/dashboard");
}
