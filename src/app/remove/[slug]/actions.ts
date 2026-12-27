"use server";

import { after } from "next/server";
import { stopOutreach } from "@/lib/outreach";
import { removePreview } from "@/lib/sites";

export async function remove(slug: string): Promise<boolean> {
  const removed = await removePreview(slug);
  // Removing a preview also stops our emails and blocks the address in Instantly.
  if (removed) after(() => stopOutreach(slug, "removed"));
  return removed;
}
