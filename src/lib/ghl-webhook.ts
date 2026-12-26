import "server-only";
import { createPublicKey, verify } from "node:crypto";

/**
 * GoHighLevel signs Marketplace webhooks with Ed25519: X-GHL-Signature is the base64 signature
 * of the raw body and X-GHL-Signature-Kid names the key. We look the key up by its ID and fall
 * back to the two keys GoHighLevel publishes.
 * https://marketplace.gohighlevel.com/docs/webhook/WebhookIntegrationGuide
 */
const PUBLISHED_KEYS = [
  "MCowBQYDK2VwAyEAzhX2Zu2n99HuGVhwjXS13e9gkypdaI/p6YN8XLpFLOY=", // from Dec 21, 2026
  "MCowBQYDK2VwAyEAi2HR1srL4o18O8BRa7gVJY7G7bupbN3H9AwJrHCDiOg=", // until Dec 21, 2026
];

const toPem = (b64: string) => `-----BEGIN PUBLIC KEY-----\n${b64.replace(/-----[^-]+-----|\s/g, "")}\n-----END PUBLIC KEY-----`;
const keyCache = new Map<string, string>();

async function keyForKid(kid: string): Promise<string | null> {
  if (!/^[\w-]{1,100}$/.test(kid)) return null;
  if (keyCache.has(kid)) return keyCache.get(kid)!;
  try {
    const res = await fetch(`https://services.leadconnectorhq.com/marketplace/webhook/verification-key/${kid}`, { signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (!res.ok) return null;
    const body = (await res.json()) as Record<string, unknown>;
    const key = [body.publicKey, body.key, (body.data as Record<string, unknown> | undefined)?.publicKey].find((v) => typeof v === "string") as string | undefined;
    if (key) keyCache.set(kid, key);
    return key ?? null;
  } catch {
    return null;
  }
}

export async function verifyGhlWebhook(rawBody: string, signature: string | null, kid: string | null): Promise<boolean> {
  if (!signature) return false;
  const sig = Buffer.from(signature, "base64");
  const fetched = kid ? await keyForKid(kid) : null;
  for (const k of [fetched, ...PUBLISHED_KEYS]) {
    if (!k) continue;
    try {
      if (verify(null, Buffer.from(rawBody), createPublicKey(toPem(k)), sig)) return true;
    } catch {
      // Not this key; try the next.
    }
  }
  return false;
}
