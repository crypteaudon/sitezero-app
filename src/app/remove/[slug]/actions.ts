"use server";

import { removePreview } from "@/lib/sites";

export async function remove(slug: string): Promise<boolean> {
  return removePreview(slug);
}
