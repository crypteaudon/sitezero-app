import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Bearer OUTREACH_API_KEY: the lead engine's key for the /api/outreach routes. */
export function outreachAuthorized(req: Request): boolean {
  const key = process.env.OUTREACH_API_KEY;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!key || key.length < 24) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}
