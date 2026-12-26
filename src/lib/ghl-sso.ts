import "server-only";
import { createDecipheriv, createHash } from "node:crypto";
import { config } from "./config";

/**
 * The signed-in user GoHighLevel hands to a Marketplace app's Custom Page. The page asks the
 * parent window (postMessage "REQUEST_USER_DATA"), gets an encrypted string back, and posts it
 * to our server, which decrypts it with the app's Shared Secret. Unknown keys are ignored, as
 * GoHighLevel says new ones may appear.
 * https://marketplace.gohighlevel.com/docs/other/user-context-marketplace-apps
 */
export interface GhlUser {
  userId: string;
  companyId?: string;
  role?: string;
  type?: string;
  /** The sub-account (location) the user has open; a SiteZero customer's site belongs to one */
  activeLocation?: string;
  email?: string;
  userName?: string;
}

/**
 * GoHighLevel encrypts with CryptoJS.AES using a passphrase: OpenSSL's format ("Salted__" +
 * 8-byte salt + ciphertext, base64), key and IV from EVP_BytesToKey with MD5, AES-256-CBC.
 * Node's crypto does the same without a library.
 */
export function decryptCryptoJs(encrypted: string, passphrase: string): string {
  const raw = Buffer.from(encrypted, "base64");
  if (raw.subarray(0, 8).toString("latin1") !== "Salted__") throw new Error("not CryptoJS passphrase output");
  const salt = raw.subarray(8, 16);
  const body = raw.subarray(16);
  const pass = Buffer.from(passphrase, "utf8");
  let derived = Buffer.alloc(0);
  let block = Buffer.alloc(0);
  while (derived.length < 48) {
    block = createHash("md5").update(Buffer.concat([block, pass, salt])).digest();
    derived = Buffer.concat([derived, block]);
  }
  const decipher = createDecipheriv("aes-256-cbc", derived.subarray(0, 32), derived.subarray(32, 48));
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}

export function decryptGhlUser(encrypted: string): GhlUser | null {
  if (!config.ghlSharedSecret || typeof encrypted !== "string" || encrypted.length > 8000) return null;
  try {
    const data = JSON.parse(decryptCryptoJs(encrypted, config.ghlSharedSecret)) as Record<string, unknown>;
    if (typeof data.userId !== "string") return null;
    const str = (k: string) => (typeof data[k] === "string" ? (data[k] as string) : undefined);
    return {
      userId: data.userId,
      companyId: str("companyId"),
      role: str("role"),
      type: str("type"),
      activeLocation: str("activeLocation"),
      email: str("email"),
      userName: str("userName"),
    };
  } catch {
    return null;
  }
}
