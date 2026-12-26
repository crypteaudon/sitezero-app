import "server-only";
import { storePublicFile } from "./storage";

/** Image types owners may upload, checked by their first bytes as well as their declared type. */
const IMAGE_TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 },
  "image/png": { ext: "png", magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/webp": { ext: "webp", magic: (b) => String.fromCharCode(...b.slice(8, 12)) === "WEBP" },
};

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_OWNER_PHOTOS = 12;

/** Detects the type from the bytes (phones often send image/jpg or octet-stream). */
export function sniffImage(bytes: Uint8Array): string | null {
  for (const [type, t] of Object.entries(IMAGE_TYPES)) if (t.magic(bytes)) return type;
  return null;
}

/**
 * Stores an owner's picture after checking it really is a JPEG, PNG or WebP under 8 MB.
 * "bad" means not an accepted image; null means storage failed.
 */
export async function storeOwnerImage(siteId: string, bytes: Uint8Array, declared: string | null, kind: "photo" | "logo"): Promise<string | null | "bad"> {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) return "bad";
  const type = sniffImage(bytes);
  if (!type || (declared && IMAGE_TYPES[declared] && declared !== type)) return "bad";
  return storePublicFile(`owners/${siteId}/${kind}-${crypto.randomUUID()}.${IMAGE_TYPES[type].ext}`, bytes, type);
}
