import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "./config";

// Public files (customer logos) in the Supabase Storage bucket "site-assets".
const BUCKET = "site-assets";

let client: SupabaseClient | null = null;
const storage = () => (client ??= createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false } })).storage;

/** Uploads (or replaces) a public file and returns its URL, or null if the upload fails. */
export async function storePublicFile(path: string, body: Uint8Array, contentType: string): Promise<string | null> {
  const { error } = await storage().from(BUCKET).upload(path, body, { contentType, upsert: true, cacheControl: "86400" });
  if (error) {
    console.error("storage:", error.message);
    return null;
  }
  return storage().from(BUCKET).getPublicUrl(path).data.publicUrl;
}
