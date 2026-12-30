"use server";

import { checkSpam } from "@/lib/spam";
import { sendOwnerLinks } from "@/lib/owner-login";

export interface LoginState {
  ok: boolean;
  message: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function requestOwnerLink(_prev: LoginState | null, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  if (!EMAIL.test(email)) return { ok: false, message: "Enter the email address you signed up with." };
  const spam = await checkSpam({ form: "login", honeypot: form.get("website"), startedAt: form.get("_t") });
  if (!spam.ok && spam.userMessage) return { ok: false, message: spam.userMessage };
  if (spam.ok) await sendOwnerLinks(email);
  return { ok: true, message: `If ${email} has a SiteZero website, a sign-in link is on its way. Check your inbox (and spam folder) in a minute. The link works for 30 minutes.` };
}
