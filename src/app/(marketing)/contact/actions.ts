"use server";

import { z } from "zod";
import { saveAuditRequest, saveContactMessage } from "@/lib/inbox";
import { TOPICS } from "@/lib/marketing";

export interface FormState {
  status: "idle" | "sent" | "error";
  message?: string;
}


const Contact = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  business: z.string().trim().max(200).optional(),
  topic: z.enum(Object.keys(TOPICS) as [keyof typeof TOPICS, ...(keyof typeof TOPICS)[]]).default("question"),
  message: z.string().trim().min(5, "Add a short message.").max(5000),
  source: z.enum(["contact", "chat"]).default("contact"),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot
});

export async function sendContact(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = Contact.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const { name, email, business, topic, message, source } = parsed.data;
  try {
    await saveContactMessage({ name, email, message, source, topic: TOPICS[topic], business: business || undefined });
    return { status: "sent", message: "Thanks, your message is in. We'll reply by email." };
  } catch (err) {
    console.error("sendContact:", err);
    return { status: "error", message: "Your message didn't send. Try again in a minute." };
  }
}

const Audit = z.object({
  website: z
    .string()
    .trim()
    .min(4, "Enter your website address.")
    .max(300)
    .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
    .refine((v) => {
      try {
        return Boolean(new URL(v).hostname.includes("."));
      } catch {
        return false;
      }
    }, "Enter a website address like yourbusiness.com."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  company: z.string().max(0).optional().or(z.literal("")), // honeypot
});

export async function requestAudit(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = Audit.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  try {
    await saveAuditRequest({ website: parsed.data.website, email: parsed.data.email });
    return { status: "sent", message: "Got it. We'll review your site and email your audit." };
  } catch (err) {
    console.error("requestAudit:", err);
    return { status: "error", message: "Your request didn't send. Try again in a minute." };
  }
}
