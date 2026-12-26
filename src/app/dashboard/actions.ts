"use server";

import { after } from "next/server";
import { updateTag } from "next/cache";
import { normalizeHex } from "@/lib/color";
import { hasServicePages } from "@/lib/features";
import { saveContactMessage } from "@/lib/inbox";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { getSession } from "@/lib/session";
import { domainTaken, fillServicePages, getSiteForDashboard, siteTag, updateSite } from "@/lib/sites";
import { storePublicFile } from "@/lib/storage";
import type { ServiceItem, Site } from "@/lib/types";
import { addDomain, domainState, normalizeDomain, removeDomain, type DomainState } from "@/lib/vercel-domains";
import { TRADE_STYLES } from "@/templates/styles/trades";

export interface ActionState {
  status: "idle" | "saved" | "error";
  message?: string;
}

/** The signed-in owner's site, read fresh, or null. Every action starts here. */
async function ownSite(): Promise<Site | null> {
  const session = await getSession();
  return session ? getSiteForDashboard(session.siteId) : null;
}

/** Shows the change on the live site at once. */
function refresh(site: Site, oldDomain?: string | null) {
  updateTag(siteTag(site.slug));
  for (const d of new Set([site.customDomain, oldDomain].filter(Boolean) as string[])) updateTag(`domain:${d}`);
}

const NOT_SIGNED_IN: ActionState = { status: "error", message: "You've been signed out. Open the dashboard again to keep going." };

// ---- Design ---------------------------------------------------------------

export async function chooseDesign(style: number): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  const count = TRADE_STYLES[site.industry].styles.length;
  if (!Number.isInteger(style) || style < 0 || style >= count) return { status: "error", message: "That design isn't available." };
  const saved = await updateSite(site.id, { content: { style } });
  if (saved) refresh(saved);
  return { status: "saved", message: "Design changed. Your site shows it now." };
}

// ---- Content --------------------------------------------------------------

const text = (v: FormDataEntryValue | null, max: number) => {
  const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  return s ? s.slice(0, max) : undefined;
};
const longText = (v: FormDataEntryValue | null, max: number) => {
  const s = typeof v === "string" ? v.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : "";
  return s ? s.slice(0, max) : undefined;
};
function jsonList<T>(v: FormDataEntryValue | null): T[] {
  try {
    const parsed = JSON.parse(typeof v === "string" ? v : "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const IMAGE_TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 },
  "image/png": { ext: "png", magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/webp": { ext: "webp", magic: (b) => String.fromCharCode(...b.slice(8, 12)) === "WEBP" },
};
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PHOTOS = 12;

/** Stores an uploaded picture after checking it really is a JPEG, PNG or WebP. */
async function storeImage(site: Site, file: File, kind: "photo" | "logo"): Promise<string | null | "bad"> {
  const type = IMAGE_TYPES[file.type];
  if (!type || file.size > MAX_BYTES) return "bad";
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!type.magic(bytes)) return "bad";
  return storePublicFile(`owners/${site.id}/${kind}-${crypto.randomUUID()}.${type.ext}`, bytes, file.type);
}

const sameServices = (a: ServiceItem[], b: ServiceItem[]) => a.length === b.length && a.every((s, i) => s.title === b[i].title);

export async function saveContent(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;

  const services = jsonList<ServiceItem>(form.get("services"))
    .map((s) => ({ title: text(s?.title ?? null, 60) ?? "", description: text(s?.description ?? null, 220) ?? "" }))
    .filter((s) => s.title)
    .slice(0, 12);
  if (!services.length) return { status: "error", message: "Keep at least one service." };

  const areas = [...new Set(jsonList<string>(form.get("areas")).map((a) => text(a, 40)).filter(Boolean) as string[])].slice(0, 30);

  // Photos: keep the ones still listed (only URLs this site already had), then add uploads.
  const had = new Set(site.content.photos ?? []);
  const photos = jsonList<string>(form.get("keepPhotos")).filter((u) => had.has(u));
  for (const f of form.getAll("newPhotos")) {
    if (!(f instanceof File) || !f.size) continue;
    if (photos.length >= MAX_PHOTOS) return { status: "error", message: `You can have up to ${MAX_PHOTOS} photos.` };
    const url = await storeImage(site, f, "photo");
    if (url === "bad") return { status: "error", message: `${f.name} isn't a JPEG, PNG or WebP under 8 MB.` };
    if (!url) return { status: "error", message: "A photo didn't upload. Try again." };
    photos.push(url);
  }

  let logo = form.get("removeLogo") === "on" ? undefined : site.content.logo;
  const logoFile = form.get("logo");
  if (logoFile instanceof File && logoFile.size) {
    const url = await storeImage(site, logoFile, "logo");
    if (url === "bad") return { status: "error", message: "The logo must be a JPEG, PNG or WebP under 8 MB." };
    if (!url) return { status: "error", message: "The logo didn't upload. Try again." };
    logo = { url };
  }
  const light = form.get("logoLight") === "on";
  if (logo) logo = { ...logo, light };
  // The logo we found on their old site: keep it, but let the owner fix its background.
  else if (site.business.logo && form.get("removeLogo") !== "on" && light !== Boolean(site.business.logo.light)) logo = { url: site.business.logo.url, light };

  const before = site.content.services?.length ? site.content.services : INDUSTRY_PROFILES[site.industry].defaultServices;
  const saved = await updateSite(site.id, {
    content: {
      headline: text(form.get("headline"), 120),
      subheadline: text(form.get("subheadline"), 220),
      about: longText(form.get("about"), 1500),
      services,
      serviceAreas: areas.length ? areas : undefined,
      hideOpenDays: form.get("showOpenDays") === "on" ? undefined : true,
      photos: photos.length ? photos : undefined,
      logo,
    },
  });
  if (!saved) return NOT_SIGNED_IN;
  refresh(saved);
  // New or renamed services need their own pages written (one Claude call, after the response).
  if (hasServicePages(saved) && !sameServices(before, services)) after(() => fillServicePages(saved.slug));
  return { status: "saved", message: "Saved. Your site shows the changes now." };
}

// ---- Domain ---------------------------------------------------------------

export async function connectDomain(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  const domain = normalizeDomain(String(form.get("domain") ?? ""));
  if (!domain) return { status: "error", message: "Enter a domain like yourbusiness.com." };
  if (domain === site.customDomain) return { status: "saved", message: "That's already your domain." };
  if (await domainTaken(domain, site.id)) return { status: "error", message: "That domain is connected to another site. Chat with us if it's yours." };
  if (!(await addDomain(domain))) return { status: "error", message: "We couldn't add that domain. Chat with us and we'll sort it out." };

  const old = site.customDomain;
  const saved = await updateSite(site.id, { customDomain: domain });
  if (old && old !== domain) await removeDomain(old);
  if (saved) refresh(saved, old);
  return { status: "saved", message: "Domain added. Now add the two records below where you bought it." };
}

export async function disconnectDomain(): Promise<ActionState> {
  const site = await ownSite();
  if (!site?.customDomain) return site ? { status: "idle" } : NOT_SIGNED_IN;
  const old = site.customDomain;
  const saved = await updateSite(site.id, { customDomain: null });
  await removeDomain(old);
  if (saved) refresh(saved, old);
  return { status: "saved", message: `${old} is disconnected.` };
}

export async function checkDomain(): Promise<DomainState> {
  const site = await ownSite();
  return site?.customDomain ? domainState(site.customDomain) : "not-added";
}

// ---- Brand colors -----------------------------------------------------------

export async function saveBrand(colors: { primary: string; accent?: string } | null): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  let brand: { primary: string; accent?: string } | undefined;
  if (colors) {
    const primary = normalizeHex(colors.primary);
    const accent = colors.accent ? normalizeHex(colors.accent) : undefined;
    if (!primary || accent === null) return { status: "error", message: "Pick colors from the color picker or enter a hex code like #1D4ED8." };
    brand = { primary, ...(accent ? { accent } : {}) };
  }
  const saved = await updateSite(site.id, { content: { brand } });
  if (saved) refresh(saved);
  return { status: "saved", message: brand ? "Colors saved. Your site uses them now." : "Back to your design's own colors." };
}

// ---- Custom design request (upsell) ------------------------------------------

export async function requestCustomDesign(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  const email = text(form.get("email"), 200);
  const phone = text(form.get("phone"), 40);
  const ideas = longText(form.get("ideas"), 3000);
  const examples = longText(form.get("examples"), 1000);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: "error", message: "Enter an email so we can send your quote." };
  if (!ideas) return { status: "error", message: "Tell us a little about what you'd like." };
  try {
    await saveContactMessage({
      name: site.business.name,
      email,
      business: site.business.name,
      topic: "Custom design request",
      source: "contact",
      message: [
        `Site: ${site.slug} (${site.industry}, ${site.plan ?? "preview"})`,
        phone && `Phone: ${phone}`,
        `What they want:\n${ideas}`,
        examples && `Sites they like:\n${examples}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
    });
  } catch {
    return { status: "error", message: "Your request didn't send. Try again, or chat with us." };
  }
  return { status: "saved", message: "Request sent. We'll email you a quote soon." };
}
