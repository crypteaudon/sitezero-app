import "server-only";
import { createClient } from "@supabase/supabase-js";
import { config, hasSupabase } from "./config";

// Messages from the marketing site: the contact form, the support chat and audit requests.
// Without Supabase (demo mode) they are only logged.

function db() {
  return createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false } });
}

export interface ContactMessage {
  name: string;
  email: string;
  business?: string;
  topic: string;
  message: string;
  source: "contact" | "chat";
}

export async function saveContactMessage(msg: ContactMessage): Promise<void> {
  if (!hasSupabase()) {
    console.info("[contact] demo mode, not stored:", msg.topic, msg.email);
    return;
  }
  const { error } = await db().from("contact_messages").insert(msg);
  if (error) throw new Error(`Supabase: ${error.message}`);
}

export async function saveAuditRequest(req: { website: string; email: string }): Promise<void> {
  if (!hasSupabase()) {
    console.info("[audit] demo mode, not stored:", req.website);
    return;
  }
  const { error } = await db().from("audit_requests").insert(req);
  if (error) throw new Error(`Supabase: ${error.message}`);
}
