import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { siteTag } from "@/lib/sites";

/** Temporary: refreshes the test site's cached pages after a manual database change. Removed next deploy. */
export async function POST() {
  revalidateTag(siteTag("sz-dashboard-test"), { expire: 0 });
  return NextResponse.json({ ok: true });
}
