"use server";

import { after } from "next/server";
import { revalidateTag, updateTag } from "next/cache";
import { normalizeHex } from "@/lib/color";
import { hasServicePages } from "@/lib/features";
import { slugify } from "@/lib/slug";
import { saveContactMessage } from "@/lib/inbox";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { getSession } from "@/lib/session";
import { billingPortalUrl } from "@/lib/billing";
import { changePlan } from "@/lib/plan-change";
import { cleanDraft, cleanFaqs, cleanHidden, cleanReviewPicks, cleanServicePages, cleanSteps, MIN_STEPS, saveDraft } from "@/lib/page-sections";
import { bookingCalendar } from "@/lib/ghl-api";
import { domainTaken, fillServicePages, getOwnerEmail, getSiteForDashboard, siteTag, updateSite } from "@/lib/sites";
import { notifyTeam } from "@/lib/admin";
import { MAX_IMAGE_BYTES, MAX_OWNER_PHOTOS, storeOwnerImage } from "@/lib/owner-images";
import { hasClaude } from "@/lib/config";
import { passwordProblem, setOwnerPassword } from "@/lib/owner-password";
import { BRAND_KIT_ON, DESIGNER_ON, LOGO_FREE, addonById, comingSoon, grantFreeLogo, hasAddon, startAddonCheckout } from "@/lib/addons";
import { designOptions as designLogoOptions, refineOption } from "@/lib/logo/ai";
import { cleanInput as cleanLogoInput, svgsFor as logoSvgs } from "@/lib/logo/builder";
import type { LogoConfig } from "@/lib/logo/types";
import { toE164 } from "@/lib/phone";
import { isPlanId, pausable, SCREENER, WINTER_PAUSE } from "@/lib/plans";
import { callTool } from "@/lib/research/claude";
import type { ServiceItem, Site, SiteContent } from "@/lib/types";
import { checkAndNotify } from "@/lib/domain-notify";
import { finishDomainPurchase, startDomainPurchase, suggestDomains, validContact } from "@/lib/domain-purchase";
import { APP_ORIGIN } from "@/lib/urls";
import { saveTextingDetails, validTexting, type TextingDetails } from "@/lib/texting";
import { guideFor, lookupDnsHost, type DnsGuide } from "@/lib/registrars";
import { addDomain, normalizeDomain, removeDomain, type DomainState } from "@/lib/vercel-domains";
import { BUDGETS } from "@/templates/budgets";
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

/** Stores an uploaded picture after checking it really is a JPEG, PNG or WebP under 8 MB. */
async function storeImage(site: Site, file: File, kind: "photo" | "logo"): Promise<string | null | "bad"> {
  if (file.size > MAX_IMAGE_BYTES) return "bad";
  return storeOwnerImage(site.id, new Uint8Array(await file.arrayBuffer()), file.type || null, kind);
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
    if (photos.length >= MAX_OWNER_PHOTOS) return { status: "error", message: `You can have up to ${MAX_OWNER_PHOTOS} photos.` };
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

  // Sections on the page: FAQs, "How it works" steps and which sections show.
  const parse = (k: string) => {
    try {
      return JSON.parse(String(form.get(k) ?? "null"));
    } catch {
      return null;
    }
  };
  const faqs = cleanFaqs(parse("faqs"));
  const steps = cleanSteps(parse("steps"));
  if (form.get("customSteps") === "on" && steps.length < MIN_STEPS) return { status: "error", message: `How it works needs at least ${MIN_STEPS} steps, each with a title.` };
  const hidden = cleanHidden(parse("hidden"));
  const picks = cleanReviewPicks(parse("featuredReviews"));
  // Service page text the owner edited (only for services that have pages on this plan).
  const pageEdits = hasServicePages(site) ? cleanServicePages(parse("servicePages"), services.map((s) => slugify(s.title))) : {};

  const before = site.content.services?.length ? site.content.services : INDUSTRY_PROFILES[site.industry].defaultServices;
  const saved = await updateSite(site.id, {
    content: {
      faqs: form.get("customFaqs") === "on" && faqs.length ? faqs : undefined,
      steps: form.get("customSteps") === "on" ? steps : undefined,
      hiddenSections: hidden.length ? hidden : undefined,
      featuredReviews: picks.length ? picks : undefined,
      servicePages: Object.keys(pageEdits).length ? { ...site.content.servicePages, ...pageEdits } : site.content.servicePages,
      headline: text(form.get("headline"), 120),
      subheadline: text(form.get("subheadline"), 220),
      about: longText(form.get("about"), 1500),
      services,
      serviceAreas: areas.length ? areas : undefined,
      hideOpenDays: form.get("showOpenDays") === "on" ? undefined : true,
      hideBudget: BUDGETS[site.industry] && form.get("askBudget") !== "on" ? true : undefined,
      photos: photos.length ? photos : undefined,
      logo,
    },
  });
  if (!saved) return NOT_SIGNED_IN;
  refresh(saved);
  // New or renamed services need their own pages written (one Claude call, after the response).
  if (hasServicePages(saved) && !sameServices(before, services)) after(() => fillServicePages(saved.slug));
  if (saved.content.spanish) after(() => refreshSpanish(saved.id));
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
  return site?.customDomain ? checkAndNotify(site) : "not-added";
}

/** Where the owner's domain DNS is managed, with that company's steps. */
export async function domainGuide(): Promise<DnsGuide | null> {
  const site = await ownSite();
  return site?.customDomain ? guideFor(await lookupDnsHost(site.customDomain)) : null;
}

/** "Do it for me": tells the team, who connect the domain with the owner (delegate access or a short call). */
export async function requestDomainHelp(): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  if (site.content.domainHelpAt) return { status: "saved", message: "We already have your request. We'll email you to set a time." };
  const email = await getOwnerEmail(site.id);
  await updateSite(site.id, { content: { domainHelpAt: new Date().toISOString() } });
  await notifyTeam({
    kind: "domain_help",
    site,
    title: `Connect domain for ${site.business.name}`,
    lines: [
      `Domain: ${site.customDomain ?? "not entered yet"}`,
      `Owner email: ${email ?? "unknown"}`,
      `Phone: ${site.business.phone ?? "unknown"}`,
      `Site: ${site.slug}`,
      "Reply to the owner within one business day: ask for delegate access at their domain company, or book a 10-minute call. Never ask for their password.",
    ],
  });
  return { status: "saved", message: "Got it. We'll email you within one business day to connect it together." };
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

// ---- Text-in photos ------------------------------------------------------------

export async function savePhotoPhones(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  const raw = String(form.get("phones") ?? "")
    .split(/[\n,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const phones = [...new Set(raw.map(toE164))];
  if (phones.some((p) => !p)) return { status: "error", message: "Enter US mobile numbers, like (770) 555-0199." };
  if (phones.length > 3) return { status: "error", message: "You can add up to 3 numbers." };
  const saved = await updateSite(site.id, { content: { photoPhones: phones.length ? (phones as string[]) : undefined } });
  if (saved) refresh(saved);
  return { status: "saved", message: phones.length ? "Saved. Photos you text from these numbers go straight onto your site." : "Photo texting is off." };
}

// ---- Spanish section -------------------------------------------------------------

/** Translates the site's own words into a Spanish section. Called when turned on and after edits. */
async function translateToSpanish(site: Site): Promise<SiteContent["spanish"] | null> {
  if (!hasClaude()) return null;
  const services = (site.content.services?.length ? site.content.services : INDUSTRY_PROFILES[site.industry].defaultServices).slice(0, 12);
  const input = await callTool({
    system:
      "You translate a small home-service business's website text into natural, plain US Spanish (Latin American, usted form). Translate faithfully: add no claims, prices, licenses, guarantees or details that aren't in the English. Keep business and place names as they are.",
    user: JSON.stringify({
      business: site.business.name,
      trade: INDUSTRY_PROFILES[site.industry].label,
      city: site.business.city ?? null,
      about: site.content.about ?? null,
      services,
    }),
    tool: {
      name: "spanish_section",
      description: "The Spanish section of the website.",
      input_schema: {
        type: "object",
        properties: {
          intro: { type: "string", description: "One or two sentences in Spanish saying the business serves Spanish-speaking customers and what trade it does, using only the facts given." },
          about: { type: "string", description: "Spanish translation of the about text, or empty if none was given." },
          services: { type: "array", items: { type: "object", properties: { title: { type: "string" }, description: { type: "string" } }, required: ["title", "description"] } },
        },
        required: ["intro", "services"],
      },
    },
    maxTokens: 2500,
    timeoutMs: 45000,
  });
  const r = input as { intro?: unknown; about?: unknown; services?: unknown } | null;
  if (!r || typeof r.intro !== "string" || !Array.isArray(r.services)) return null;
  const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  return {
    intro: clean(r.intro, 400),
    about: clean(r.about, 1800) || undefined,
    services: r.services
      .map((s) => ({ title: clean((s as { title?: unknown })?.title, 80), description: clean((s as { description?: unknown })?.description, 300) }))
      .filter((s) => s.title)
      .slice(0, 12),
    updatedAt: new Date().toISOString(),
  };
}

export async function setSpanish(on: boolean): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  if (!on) {
    const saved = await updateSite(site.id, { content: { spanish: undefined } });
    if (saved) refresh(saved);
    return { status: "saved", message: "Spanish section removed." };
  }
  const spanish = await translateToSpanish(site);
  if (!spanish) return { status: "error", message: "We couldn't write the Spanish section just now. Try again in a minute." };
  const saved = await updateSite(site.id, { content: { spanish } });
  if (saved) refresh(saved);
  return { status: "saved", message: "Spanish section added. It updates when you save changes to your content." };
}

/** Keeps the Spanish section in step with English edits (runs after the response). */
async function refreshSpanish(siteId: string): Promise<void> {
  const site = await getSiteForDashboard(siteId);
  if (!site?.content.spanish) return;
  const spanish = await translateToSpanish(site);
  if (!spanish) return;
  const saved = await updateSite(site.id, { content: { spanish } });
  if (saved) {
    revalidateTag(siteTag(saved.slug), { expire: 0 });
    if (saved.customDomain) revalidateTag(`domain:${saved.customDomain}`, { expire: 0 });
  }
}

// ---- Add-ons and winter pause (fulfilled by us in GoHighLevel) ----------------------

async function notifyUs(site: Site, topic: string, lines: string[], email?: string) {
  await saveContactMessage({
    name: site.business.name,
    email: email ?? "dashboard@sitezero.invalid",
    business: site.business.name,
    topic,
    source: "contact",
    message: [`Site: ${site.slug} (${site.industry}, ${site.plan ?? "preview"})`, ...lines].join("\n"),
  }).catch((e) => console.error("notify:", e));
}

export async function requestScreener(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  const hours = text(form.get("hours"), 200);
  if (!hours) return { status: "error", message: "Choose when the screener should answer." };
  await notifyUs(site, `Add-on: ${SCREENER.name}`, [`Hours: ${hours}`]);
  const saved = await updateSite(site.id, { content: { screener: { requestedAt: new Date().toISOString(), hours, status: "requested" } } });
  if (saved) refresh(saved);
  return { status: "saved", message: `Requested. We'll set up your screener and confirm before your first $${SCREENER.monthly} charge.` };
}

export async function requestWinterPause(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  if (!pausable(site.industry)) return { status: "error", message: "Winter pause isn't available for this trade." };
  const start = text(form.get("start"), 20);
  const months = Number(form.get("months"));
  if (!start || !/^\d{4}-\d{2}$/.test(start) || !Number.isInteger(months) || months < 1 || months > WINTER_PAUSE.maxMonths) {
    return { status: "error", message: `Pick a start month and 1 to ${WINTER_PAUSE.maxMonths} months.` };
  }
  await notifyUs(site, "Winter pause request", [`Start: ${start}`, `Months: ${months}`]);
  const saved = await updateSite(site.id, { content: { winterPause: { requestedAt: new Date().toISOString(), start, months, status: "requested" } } });
  if (saved) refresh(saved);
  return { status: "saved", message: "Requested. We'll confirm by email and switch your billing for those months." };
}

// ---- New domain (bought through us at cost) --------------------------------

export interface NewDomainOffer {
  domain: string;
  price: number;
  renewalPrice: number;
}

export async function searchNewDomains(query?: string): Promise<{ offers: NewDomainOffer[]; error?: string }> {
  const site = await ownSite();
  if (!site) return { offers: [], error: NOT_SIGNED_IN.message };
  try {
    return { offers: await suggestDomains(site, query?.trim().slice(0, 80)) };
  } catch {
    return { offers: [], error: "Domain search isn't working right now. Try again in a minute." };
  }
}

export async function buyNewDomain(input: {
  domain: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address1: string;
  city: string;
  state: string;
  zip: string;
  embedded?: boolean;
}): Promise<{ clientSecret?: string; price?: number; error?: string }> {
  const site = await ownSite();
  if (!site) return { error: NOT_SIGNED_IN.message };
  if (site.status !== "active") return { error: "Your site needs to be live before you can buy a domain." };
  if (site.customDomain) return { error: "Your site already has a domain. Disconnect it first." };
  const domain = normalizeDomain(input.domain);
  if (!domain) return { error: "Pick a domain from the list." };
  const contact = {
    firstName: input.firstName.trim().slice(0, 60),
    lastName: input.lastName.trim().slice(0, 60),
    email: input.email.trim().toLowerCase().slice(0, 200),
    phone: toE164(input.phone) ?? "",
    address1: input.address1.trim().slice(0, 120),
    city: input.city.trim().slice(0, 60),
    state: input.state.trim().toUpperCase().slice(0, 2),
    zip: input.zip.trim().slice(0, 10),
    country: "US",
  };
  const invalid = validContact(contact);
  if (invalid) return { error: invalid };
  try {
    return await startDomainPurchase(site, domain, contact, `${APP_ORIGIN}/dashboard/domain?bought=1${input.embedded ? "&embed=1" : ""}`);
  } catch (err) {
    return { error: err instanceof Error && err.message.includes("available") ? err.message : "We couldn't start the payment. Try again, or chat with us." };
  }
}

/** Called when the owner comes back from paying; registers the domain if the payment went through. */
export async function finishNewDomain(): Promise<"none" | "pending" | "registered" | "failed" | "unpaid"> {
  const site = await ownSite();
  if (!site) return "none";
  const status = await finishDomainPurchase(site);
  const fresh = await getSiteForDashboard(site.id);
  if (fresh) refresh(fresh);
  return status;
}

// ---- Texting approval (A2P 10DLC) -------------------------------------------

export async function submitTextingDetails(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  if (site.content.texting?.status === "approved") return { status: "saved", message: "Texting is already approved." };
  const v = (k: string, max = 120) => String(form.get(k) ?? "").trim().slice(0, max);
  const details = {
    legalName: v("legalName"),
    businessType: v("businessType", 20) as TextingDetails["businessType"],
    ein: v("ein", 12) || undefined,
    contactFirst: v("contactFirst", 60),
    contactLast: v("contactLast", 60),
    contactEmail: v("contactEmail", 200).toLowerCase(),
    contactPhone: toE164(v("contactPhone", 30)) ?? "",
    street: v("street"),
    city: v("city", 60),
    state: v("state", 2).toUpperCase(),
    zip: v("zip", 10),
  };
  const invalid = validTexting(details);
  if (invalid) return { status: "error", message: invalid };
  try {
    await saveTextingDetails(site, details);
  } catch {
    return { status: "error", message: "We couldn't save that. Try again, or chat with us." };
  }
  const fresh = await getSiteForDashboard(site.id);
  if (fresh) refresh(fresh);
  return { status: "saved", message: "Thanks. We'll submit it today; carriers usually approve within a few business days." };
}

/** A Stripe billing portal link for the signed-in owner, opened by the Manage billing button. */
export async function openBilling(): Promise<{ url: string } | { error: string }> {
  const session = await getSession();
  if (!session) return { error: "Your session ended. Sign in again." };
  const site = await getSiteForDashboard(session.siteId);
  if (!site) return { error: "We couldn't find your site." };
  try {
    const url = await billingPortalUrl(site, `${APP_ORIGIN}/dashboard/plan?from=billing`);
    return url ? { url } : { error: "We couldn't find your billing details. Chat with us and we'll sort it out." };
  } catch (err) {
    console.error("billing portal:", err);
    return { error: "Billing didn't open. Try again in a minute, or chat with us." };
  }
}

// ---- Plan ----------------------------------------------------------------

/** Switches the owner's plan (Stripe, GoHighLevel and the site together). */
export async function switchPlan(plan: string): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  if (!isPlanId(plan)) return { status: "error", message: "That plan isn't available." };
  const res = await changePlan(site, plan);
  if (res.ok) {
    const fresh = await getSiteForDashboard(site.id);
    if (fresh) refresh(fresh);
  }
  return { status: res.ok ? "saved" : "error", message: res.message };
}

// ---- Online booking ---------------------------------------------------------

/** Turns the website's "Book an estimate" button on (finding the app calendar to use) or off. */
export async function setBooking(on: boolean): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  if (site.plan !== "leads" && site.plan !== "ai") return { status: "error", message: "Online booking comes with Site + Leads and Site + AI." };
  if (!on) {
    if (!site.content.booking) return { status: "saved", message: "Online booking is off." };
    const saved = await updateSite(site.id, { content: { booking: { ...site.content.booking, enabled: false, updatedAt: new Date().toISOString() } } });
    if (saved) refresh(saved);
    return { status: "saved", message: "The Book an estimate button is off. Your request form still works." };
  }
  if (!site.ghlLocationId) return { status: "error", message: "Your SiteZero app account isn't linked yet. Chat with us and we'll finish setting it up." };
  const cal = await bookingCalendar(site.ghlLocationId);
  if (!cal) return { status: "error", message: "We couldn't find a calendar in your SiteZero app. Chat with us and we'll set one up for you." };
  const saved = await updateSite(site.id, { content: { booking: { enabled: true, url: cal.url, calendarId: cal.id, calendarName: cal.name, updatedAt: new Date().toISOString() } } });
  if (saved) refresh(saved);
  return { status: "saved", message: "Book an estimate is on. Your website shows it next to the request form." };
}

// ---- Page sections and live preview ------------------------------------------

/** Stores unsaved edits for the live preview (never shown on the real site). */
export async function previewDraft(draft: unknown): Promise<{ ok: boolean }> {
  const site = await ownSite();
  if (!site) return { ok: false };
  await saveDraft(site.id, cleanDraft(draft));
  return { ok: true };
}

/** Writes pages for services that don't have one yet (one AI call, after the reply). */
export async function writeMissingPages(): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return NOT_SIGNED_IN;
  if (!hasServicePages(site)) return { status: "error", message: "Service pages come with Site + Leads and Site + AI." };
  after(() => fillServicePages(site.slug));
  return { status: "saved", message: "Writing your service pages. Refresh this page in about a minute to edit them." };
}

// ---- Dashboard password ------------------------------------------------------

/** Sets or changes the owner's dashboard password (optional; the email link always works too). */
export async function saveDashboardPassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return { status: "error", message: "Your session ended. Sign in again." };
  const email = await getOwnerEmail(site.id);
  if (!email) return { status: "error", message: "We don't have an email on file for this site yet. Contact us and we'll add it." };
  const pw = String(form.get("password") ?? "");
  const again = String(form.get("confirm") ?? "");
  const problem = passwordProblem(pw, email);
  if (problem) return { status: "error", message: problem };
  if (pw !== again) return { status: "error", message: "The two passwords don't match." };
  try {
    await setOwnerPassword(email, pw, site.business.name);
  } catch (err) {
    console.error("saveDashboardPassword:", err);
    return { status: "error", message: "Couldn't save your password. Try again in a minute." };
  }
  revalidateTag(siteTag(site.slug), { expire: 0 });
  return { status: "saved", message: `Password saved. Sign in at mysitezero.com/login with ${email} and this password.` };
}

// ---- Add-ons -------------------------------------------------------------------

/** Opens an embedded checkout for an add-on. Live sites only (add-ons need a plan). */
export async function startAddon(id: string): Promise<{ clientSecret?: string; error?: string }> {
  const site = await ownSite();
  if (!site) return { error: "Your session ended. Sign in again." };
  if (site.status !== "active") return { error: "Add-ons are for live sites. Choose a plan first." };
  const addon = addonById(id);
  if (!addon) return { error: "That add-on isn't available." };
  if (comingSoon(addon.id)) return { error: `${addon.name} is coming soon.` };
  if (hasAddon(site, addon.id)) return { error: "You already have this one." };
  // Logos start in the logo builder; a brand kit is only added to a logo we designed.
  if (addon.id === "logo") return { error: "Design your logo first, then pick it to check out." };
  if (addon.id === "brand_kit" && !BRAND_KIT_ON) return { error: "The brand kit isn't available right now." };
  if (addon.id === "brand_kit" && !site.content.logoDesign?.final) return { error: "The brand kit is built from the logo we design with you. Design your logo first." };
  try {
    const { clientSecret } = await startAddonCheckout(site, addon.id, `${APP_ORIGIN}/dashboard/addons`);
    return { clientSecret };
  } catch (err) {
    console.error("startAddon:", err);
    return { error: "We couldn't open checkout just now. Try again in a minute." };
  }
}

/** Saves the price ranges for the Instant price estimate. */
export async function saveEstimates(_prev: ActionState, form: FormData): Promise<ActionState> {
  const site = await ownSite();
  if (!site) return { status: "error", message: "Your session ended. Sign in again." };
  if (comingSoon("estimate")) return { status: "error", message: "Instant price estimate is coming soon." };
  if (!hasAddon(site, "estimate")) return { status: "error", message: "Add Instant price estimate first." };
  const services = form.getAll("service").map(String);
  const items: { service: string; low: number; high: number; note?: string }[] = [];
  for (let i = 0; i < services.length; i++) {
    const low = Number(String(form.getAll("low")[i] ?? "").replace(/[$,\s]/g, ""));
    const high = Number(String(form.getAll("high")[i] ?? "").replace(/[$,\s]/g, ""));
    const note = String(form.getAll("note")[i] ?? "").trim().slice(0, 120);
    if (!low && !high) continue;
    if (!Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high < low || high > 1_000_000)
      return { status: "error", message: `Check the prices for ${services[i]}: the low price must be above 0 and no more than the high price.` };
    items.push({ service: services[i]!.slice(0, 80), low: Math.round(low), high: Math.round(high), ...(note ? { note } : {}) });
  }
  const updated = await updateSite(site.id, { content: { estimates: items } });
  if (updated) refresh(updated);
  return { status: "saved", message: items.length ? `Saved. ${items.length} price range${items.length === 1 ? "" : "s"} now show on your site.` : "Saved. No price ranges are set, so nothing shows on your site." };
}

// ---- Logo builder ---------------------------------------------------------

export interface LogoRound {
  error?: string;
  rounds?: number;
  options?: { config: LogoConfig; svg: string; why?: string }[];
  refinesLeft?: number;
}

/** Makes a round of logo options from the creative brief (two rounds, then a designer). */
export async function makeLogoOptions(raw: unknown, feedback?: { notes?: string; liked?: number[] }): Promise<LogoRound> {
  const site = await ownSite();
  if (!site) return { error: "Your session ended. Sign in again." };
  const d = site.content.logoDesign ?? { rounds: 0 };
  if (d.final) return { error: "Your logo is already done. Write to support@mysitezero.com to change it." };
  if (d.rounds >= 2) return { error: "You've seen both rounds. Ask our designer and they'll take it from here." };
  const input = cleanLogoInput(raw, site.industry);
  if (typeof input === "string") return { error: input };
  const round = (d.rounds + 1) as 1 | 2;
  const liked = (feedback?.liked ?? []).filter((i) => Number.isInteger(i) && d.options?.[i]).slice(0, 6);
  const fb = round === 2 ? { notes: String(feedback?.notes ?? "").trim().slice(0, 800), liked } : undefined;
  const { configs, reasons } = await designLogoOptions(input, round, fb ? { notes: fb.notes, liked: liked.map((i) => d.options![i]!) } : undefined, d.options);
  // A new round clears refined versions (the refinement count carries over).
  const refine = d.refine ? { ...d.refine, options: [], reasons: [] } : undefined;
  await updateSite(site.id, { content: { logoDesign: { ...d, input, rounds: round, options: configs, reasons, ...(refine ? { refine } : {}), ...(fb ? { feedback: fb } : {}) } } });
  const svgs = logoSvgs(configs);
  return { rounds: round, options: configs.map((config, i) => ({ config, svg: svgs[i]!, why: reasons[i] ?? "" })) };
}

/** Polishes one option the owner liked into three refined versions (3 refinements in all). */
export async function refineLogo(index: number, from: "options" | "refined", note: string): Promise<LogoRound> {
  const site = await ownSite();
  if (!site) return { error: "Your session ended. Sign in again." };
  const d = site.content.logoDesign;
  if (!d?.input) return { error: "Show your logos first." };
  if (d.final) return { error: "Your logo is already done." };
  const base = from === "refined" ? d.refine?.options[index] : d.options?.[index];
  if (!base) return { error: "That option expired. Show your logos again." };
  const count = (d.refine?.count ?? 0) + 1;
  if (count > 3) return { error: "You've used all 3 refinements. Pick a version, or ask our designer." };
  const r = await refineOption(d.input, base, String(note ?? "").trim().slice(0, 500));
  if (!r) return { error: "We couldn't refine that one just now. Try again in a minute." };
  await updateSite(site.id, { content: { logoDesign: { ...d, refine: { from: base, options: r.configs, reasons: r.reasons, count } } } });
  const svgs = logoSvgs(r.configs);
  return { rounds: d.rounds, refinesLeft: 3 - count, options: r.configs.map((config, i) => ({ config, svg: svgs[i]!, why: r.reasons[i] ?? "" })) };
}

/** Picks one of the current options (or a refined version) and opens checkout for the logo or the brand kit. */
export async function pickLogo(index: number, product: string, from: "options" | "refined" = "options"): Promise<{ clientSecret?: string; done?: boolean; error?: string }> {
  const site = await ownSite();
  if (!site) return { error: "Your session ended. Sign in again." };
  if (site.status !== "active") return { error: "Logos are for live sites. Choose a plan first, then come back to pick your logo." };
  if (product !== "logo" && product !== "brand_kit") return { error: "Pick the logo or the brand kit." };
  if (product === "brand_kit" && !BRAND_KIT_ON) return { error: "The brand kit isn't available right now." };
  const d = site.content.logoDesign;
  const config = from === "refined" ? d?.refine?.options[index] : d?.options?.[index];
  if (!d || !config) return { error: "Those options expired. Show your logos again." };
  if (hasAddon(site, product)) return { error: "You already have this one." };
  await updateSite(site.id, { content: { logoDesign: { ...d, pending: { config, product } } } });
  if (product === "logo" && LOGO_FREE) {
    try {
      await grantFreeLogo((await getSiteForDashboard(site.id)) ?? site);
      return { done: true };
    } catch (err) {
      console.error("pickLogo free:", err);
      return { error: "We couldn't save your logo just now. Try again in a minute." };
    }
  }
  try {
    return await startAddonCheckout(site, product, `${APP_ORIGIN}/dashboard/addons`);
  } catch (err) {
    console.error("pickLogo:", err);
    return { error: "We couldn't open checkout just now. Try again in a minute." };
  }
}

/** After two rounds: hand the logo to a designer (paid the same as the logo or brand kit). */
export async function askLogoDesigner(notes: string, product: string): Promise<{ clientSecret?: string; done?: boolean; error?: string }> {
  const site = await ownSite();
  if (!site) return { error: "Your session ended. Sign in again." };
  if (!DESIGNER_ON) return { error: "Designer help isn't available right now. Refine the option you like best instead." };
  if (site.status !== "active") return { error: "Logos are for live sites. Choose a plan first." };
  if (product !== "logo" && product !== "brand_kit") return { error: "Pick the logo or the brand kit." };
  if (product === "brand_kit" && !BRAND_KIT_ON) return { error: "The brand kit isn't available right now." };
  const d = site.content.logoDesign;
  if (!d || d.rounds < 2) return { error: "See both rounds of options first." };
  if (hasAddon(site, product)) return { error: "You already have this one. Write to support@mysitezero.com and we'll help." };
  const clean = String(notes ?? "").trim().slice(0, 1500);
  const next = { ...d, manual: { notes: clean, product: product as "logo" | "brand_kit", requestedAt: new Date().toISOString() } };
  delete next.pending;
  await updateSite(site.id, { content: { logoDesign: next } });
  if (product === "logo" && LOGO_FREE) {
    try {
      await grantFreeLogo((await getSiteForDashboard(site.id)) ?? site, true);
      return { done: true };
    } catch (err) {
      console.error("askLogoDesigner free:", err);
      return { error: "We couldn't send that just now. Try again in a minute." };
    }
  }
  try {
    return await startAddonCheckout(site, product, `${APP_ORIGIN}/dashboard/addons`, { manual: "1" });
  } catch (err) {
    console.error("askLogoDesigner:", err);
    return { error: "We couldn't open checkout just now. Try again in a minute." };
  }
}

/** Uploads the owner's current logo for the logo brief (JPEG, PNG or WebP, under 8 MB). */
export async function uploadBriefLogo(form: FormData): Promise<{ url?: string; error?: string }> {
  const site = await ownSite();
  if (!site) return { error: "Your session ended. Sign in again." };
  const file = form.get("logo");
  if (!(file instanceof File) || !file.size) return { error: "Choose a picture of your logo." };
  const url = await storeImage(site, file, "logo");
  if (url === "bad") return { error: "Use a JPEG, PNG or WebP picture under 8 MB." };
  if (!url) return { error: "The logo didn't upload. Try again." };
  return { url };
}
