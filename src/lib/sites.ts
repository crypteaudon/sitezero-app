import { isPlanId } from "./plans";
import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config, hasSupabase } from "./config";
import { DEMO_SITES } from "./demo-data";
import { INDUSTRY_PROFILES } from "./industries";
import { writeServicePages } from "./research/service-pages";
import type { BusinessData, Industry, PlanId, Site, SiteContent, SiteSource, SiteStatus } from "./types";
import { isIndustry } from "./types";

// ---------------------------------------------------------------------------
// Storage. Supabase when configured, otherwise an in-memory store (demo mode).
// Sample sites (slug "demo-*") always come from code so they work everywhere.
// ---------------------------------------------------------------------------

interface SiteRow {
  id: string;
  slug: string;
  status: SiteStatus;
  industry: string;
  source: SiteSource;
  place_id: string | null;
  owner_email: string | null;
  business: BusinessData;
  content: SiteContent | null;
  custom_domain: string | null;
  plan?: PlanId | null;
  claim_token: string | null;
  manage_token?: string | null;
  ghl_location_id?: string | null;
  preview_expires_at: string | null;
  created_at: string;
}

let client: SupabaseClient | null = null;
export function db(): SupabaseClient {
  client ??= createClient(config.supabaseUrl, config.supabaseServiceKey, {
    auth: { persistSession: false },
  });
  return client;
}

const memory = globalThis as unknown as { __sitezeroSites?: Map<string, SiteRow> };
function memoryStore(): Map<string, SiteRow> {
  memory.__sitezeroSites ??= new Map();
  return memory.__sitezeroSites;
}

function toSite(row: SiteRow): Site {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    industry: isIndustry(row.industry) ? row.industry : "hvac",
    source: row.source,
    business: row.business,
    content: row.content ?? {},
    customDomain: row.custom_domain,
    plan: row.plan ?? null,
    ghlLocationId: row.ghl_location_id ?? null,
    previewExpiresAt: row.preview_expires_at,
    createdAt: row.created_at,
  };
}

const COLUMNS =
  "id,slug,status,industry,source,place_id,owner_email,business,content,custom_domain,plan,claim_token,manage_token,ghl_location_id,preview_expires_at,created_at";

async function findRow(column: "id" | "slug" | "custom_domain" | "place_id" | "manage_token" | "ghl_location_id", value: string): Promise<SiteRow | null> {
  if (!hasSupabase()) {
    const key = column === "slug" ? "slug" : column;
    for (const row of memoryStore().values()) if (row[key] === value) return row;
    return null;
  }
  const { data, error } = await db().from("sites").select(COLUMNS).eq(column, value).maybeSingle();
  if (error) throw new Error(`Supabase: ${error.message}`);
  return (data as SiteRow | null) ?? null;
}

// ---------------------------------------------------------------------------
// Reads (cached; invalidated with the site's tag when it changes)
// ---------------------------------------------------------------------------

export const siteTag = (slug: string) => `site:${slug}`;

export async function getSiteBySlug(slug: string): Promise<Site | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(siteTag(slug));

  const demo = DEMO_SITES.find((s) => s.slug === slug);
  if (demo) return demo;
  const row = await findRow("slug", slug);
  return row ? toSite(row) : null;
}

export async function getSiteByDomain(domain: string): Promise<Site | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(`domain:${domain}`);

  const row = await findRow("custom_domain", domain.toLowerCase().replace(/^www\./, ""));
  if (row) cacheTag(siteTag(row.slug));
  return row ? toSite(row) : null;
}

/** A site from the /s/<key> route: "<slug>" or "@<custom domain>". */
export async function resolveSite(key: string): Promise<Site | null> {
  const decoded = decodeURIComponent(key);
  return decoded.startsWith("@") ? getSiteByDomain(decoded.slice(1)) : getSiteBySlug(decoded);
}

/** For the claim page: checks an outbound claim token without caching it. */
export async function checkClaimToken(slug: string, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const row = await findRow("slug", slug);
  return Boolean(row?.claim_token && row.claim_token === token);
}

// ---------------------------------------------------------------------------
// Dashboard (never cached: owners must see their own edits at once)
// ---------------------------------------------------------------------------

/** The site a dashboard session manages, read fresh. */
export async function getSiteForDashboard(id: string): Promise<Site | null> {
  if (!id) return null;
  const row = await findRow("id", id);
  return row && row.source !== ("demo" as SiteSource) ? toSite(row) : null;
}

/** Owner link check: the site whose private manage token this is, if the slug matches too. */
export async function findSiteByManageToken(slug: string, token: string): Promise<Site | null> {
  if (!token || token.length < 20) return null;
  const row = await findRow("manage_token", token);
  return row && row.slug === slug ? toSite(row) : null;
}

/** The site linked to a GoHighLevel sub-account (set when GoHighLevel creates it on purchase). */
export async function findSiteByGhlLocation(locationId: string): Promise<Site | null> {
  if (!locationId) return null;
  const row = await findRow("ghl_location_id", locationId);
  return row ? toSite(row) : null;
}

/** Returns the site's private owner-link token, creating one if it has none. */
export async function ensureManageToken(slug: string): Promise<string | null> {
  const row = await findRow("slug", slug);
  if (!row) return null;
  if (row.manage_token) return row.manage_token;
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString("base64url");
  await saveRow({ ...row, manage_token: token });
  return token;
}

/** The owner's email on file (set at claim), or null. */
export async function getOwnerEmail(id: string): Promise<string | null> {
  const row = await findRow("id", id);
  return row?.owner_email ?? null;
}

/** Keeps a site's plan and live/ended state in step with its Stripe subscription. */
export async function setSitePlanStatus(id: string, plan: PlanId, status: SiteStatus): Promise<void> {
  const row = await findRow("id", id);
  if (!row || (row.plan === plan && row.status === status)) return;
  await saveRow({ ...row, plan, status });
  revalidateTag(siteTag(row.slug), { expire: 0 });
  if (row.custom_domain) revalidateTag(`domain:${row.custom_domain}`, { expire: 0 });
}

/** Every site that has been claimed (live or ended), for the daily billing check. */
export async function claimedSites(): Promise<Site[]> {
  if (!hasSupabase()) return [];
  const { data } = await db().from("sites").select(COLUMNS).in("status", ["active", "cancelled"]).neq("source", "demo");
  return ((data ?? []) as SiteRow[]).map(toSite);
}

/** Live sites with their own domain that we haven't seen connected yet. */
export async function sitesAwaitingDomain(): Promise<Site[]> {
  const { data } = await db().from("sites").select(COLUMNS).eq("status", "active").not("custom_domain", "is", null).limit(200);
  return ((data ?? []) as unknown as SiteRow[]).map(toSite).filter((s) => !s.content.domainConnectedAt);
}

/** Sites with a domain purchase that was started but not finished (paid or not). */
export async function sitesWithPendingDomainPurchase(): Promise<Site[]> {
  const { data } = await db().from("sites").select(COLUMNS).eq("content->domainPurchase->>status", "pending").limit(100);
  return ((data ?? []) as unknown as SiteRow[]).map(toSite);
}

/** Another site already uses this domain (so it can't be connected twice). */
export async function domainTaken(domain: string, exceptId: string): Promise<boolean> {
  const row = await findRow("custom_domain", domain);
  return Boolean(row && row.id !== exceptId);
}

/**
 * Saves an owner's edits. `content` is merged into what's stored (keys set to undefined are
 * removed). Returns the saved site; the caller refreshes the site's cache tags.
 */
export async function updateSite(id: string, patch: { content?: Partial<SiteContent>; customDomain?: string | null }): Promise<Site | null> {
  const row = await findRow("id", id);
  if (!row) return null;
  const content: SiteContent = { ...(row.content ?? {}) };
  for (const [k, v] of Object.entries(patch.content ?? {})) {
    if (v === undefined) delete (content as Record<string, unknown>)[k];
    else (content as Record<string, unknown>)[k] = v;
  }
  const next: SiteRow = { ...row, content };
  if (patch.customDomain !== undefined) next.custom_domain = patch.customDomain;
  await saveRow(next);
  return toSite(next);
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export { slugify } from "./slug";
import { slugify } from "./slug";

async function uniqueSlug(base: string): Promise<string> {
  const root = base || "site";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    if (candidate.startsWith("demo-")) continue;
    if (!(await findRow("slug", candidate))) return candidate;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

export interface CreateSiteInput {
  placeId: string | null;
  industry: Industry;
  business: BusinessData;
  ownerEmail: string;
  source: Exclude<SiteSource, "demo">;
  /** Copy drafted from the business's current website, if any */
  content?: SiteContent;
}

/**
 * Creates a preview site, or reuses the existing preview for the same Google place.
 * Returns the slug.
 */
export async function createPreviewSite(input: CreateSiteInput): Promise<string> {
  if (input.placeId) {
    const existing = await findRow("place_id", input.placeId);
    if (existing && existing.status === "preview") {
      // Unclaimed previews aren't editable yet, so fresh research can replace earlier research.
      const content = input.content ? { ...existing.content, ...input.content } : existing.content;
      await saveRow({ ...existing, owner_email: input.ownerEmail, industry: input.industry, business: { ...input.business, logo: input.business.logo ?? existing.business.logo }, content });
      revalidateTag(siteTag(existing.slug), { expire: 0 });
      return existing.slug;
    }
    if (existing) return existing.slug;
  }

  const slug = await uniqueSlug(slugify(input.business.name));
  const now = new Date();
  const expires = new Date(now.getTime() + config.previewDays * 86_400_000);

  const row: SiteRow = {
    id: crypto.randomUUID(),
    slug,
    status: "preview",
    industry: input.industry,
    source: input.source,
    place_id: input.placeId,
    owner_email: input.ownerEmail,
    business: input.business,
    content: input.content ?? {},
    custom_domain: null,
    claim_token: input.source === "outbound" ? crypto.randomUUID().replace(/-/g, "") : null,
    preview_expires_at: expires.toISOString(),
    created_at: now.toISOString(),
  };
  await saveRow(row, true);
  revalidateTag(siteTag(slug), { expire: 0 });
  return slug;
}

/**
 * Writes the service page bodies for a site and saves them. Slow (one long Claude call), so
 * it runs after the response, e.g. with after() when a preview is created.
 */
export async function fillServicePages(slug: string): Promise<void> {
  const row = await findRow("slug", slug);
  if (!row) return;
  const site = toSite(row);
  const services = site.content.services?.length ? site.content.services : INDUSTRY_PROFILES[site.industry].defaultServices;
  // Only services without a page yet: pages the owner edited (or we wrote before) are kept.
  const have = site.content.servicePages ?? {};
  const missing = services.filter((s) => !have[slugify(s.title)]);
  if (!missing.length) return;
  const pages = await writeServicePages(site, missing);
  if (!pages) return;
  // Read again so edits made while Claude was writing aren't lost.
  const fresh = (await findRow("slug", slug)) ?? row;
  const current = toSite(fresh).content.servicePages ?? {};
  await saveRow({ ...fresh, content: { ...(fresh.content ?? {}), servicePages: { ...pages, ...current } } });
  revalidateTag(siteTag(slug), { expire: 0 });
}

async function saveRow(row: SiteRow, isNew = false): Promise<void> {
  if (!hasSupabase()) {
    memoryStore().set(row.id, row);
    return;
  }
  const { error } = isNew
    ? await db().from("sites").insert(row)
    : await db().from("sites").update(row).eq("id", row.id);
  if (error) throw new Error(`Supabase: ${error.message}`);
}

/** Records a generator sign-up (email gate). Kept separate from sites for the nurture sequence. */
export async function recordLead(lead: { email: string; slug: string; placeId: string | null }): Promise<void> {
  if (!hasSupabase()) return;
  const { error } = await db()
    .from("generator_leads")
    .insert({ email: lead.email, site_slug: lead.slug, place_id: lead.placeId });
  if (error) console.error("generator_leads insert failed:", error.message);
}

/** Records the plan someone chose on the claim page; returns its id for the checkout link. */
export async function recordClaimIntent(intent: {
  slug: string;
  plan: string;
  period: string;
  email: string;
  doneForYou: boolean;
  outbound: boolean;
}): Promise<string> {
  const id = crypto.randomUUID();
  if (!hasSupabase()) return id;
  const { error } = await db().from("claim_intents").insert({
    id,
    site_slug: intent.slug,
    plan: intent.plan,
    period: intent.period,
    email: intent.email.toLowerCase(),
    done_for_you: intent.doneForYou,
    outbound: intent.outbound,
  });
  if (error) console.error("claim_intents insert failed:", error.message);
  return id;
}

export interface ClaimMatch {
  id: string;
  slug: string;
  plan: string;
  doneForYou: boolean;
  outbound: boolean;
  email: string;
}

/** The newest unfulfilled claim (last 14 days) made with this email. */
export async function findOpenClaimByEmail(email: string): Promise<ClaimMatch | null> {
  if (!hasSupabase() || !email) return null;
  const since = new Date(Date.now() - 14 * 86400_000).toISOString();
  const { data } = await db()
    .from("claim_intents")
    .select("id,site_slug,plan,done_for_you,outbound,email")
    .ilike("email", email.trim())
    .is("fulfilled_at", null)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return { id: data.id, slug: data.site_slug, plan: data.plan, doneForYou: data.done_for_you, outbound: data.outbound, email: data.email };
}

/**
 * Puts a claimed site live: links its GoHighLevel account, sets the plan, ends the preview and
 * marks the claim fulfilled. Returns the slug, or null if the site is gone or already linked
 * to a different account.
 */
export async function activateClaim(claim: ClaimMatch, locationId: string): Promise<string | null> {
  const row = await findRow("slug", claim.slug);
  if (!row) return null;
  if (row.ghl_location_id && row.ghl_location_id !== locationId) return null;
  await saveRow({
    ...row,
    status: "active",
    plan: isPlanId(claim.plan) ? claim.plan : "site",
    ghl_location_id: locationId,
    owner_email: row.owner_email ?? claim.email,
    preview_expires_at: null,
  });
  await db().from("claim_intents").update({ fulfilled_at: new Date().toISOString(), ghl_location_id: locationId }).eq("id", claim.id);
  revalidateTag(siteTag(claim.slug), { expire: 0 });
  if (row.custom_domain) revalidateTag(`domain:${row.custom_domain}`, { expire: 0 });
  return claim.slug;
}

/**
 * Takes a preview down at the business's request ("Remove preview" on the preview bar). Anyone
 * with the link can do this: it only hides an unclaimed preview, and owners must be able to
 * remove a page about their business without proving anything. Live sites are never touched.
 */
export async function removePreview(slug: string): Promise<boolean> {
  const row = await findRow("slug", slug);
  if (!row || row.status !== "preview" || row.source === ("demo" as SiteSource)) return false;
  const now = new Date().toISOString();
  await saveRow({ ...row, content: { ...(row.content ?? {}), removedAt: now }, preview_expires_at: now });
  revalidateTag(siteTag(slug), { expire: 0 });
  return true;
}

/** The claim token of an outbound preview (waives the setup fee when used on the claim page). */
export async function getClaimToken(slug: string): Promise<string | null> {
  const row = await findRow("slug", slug);
  return row?.claim_token ?? null;
}
