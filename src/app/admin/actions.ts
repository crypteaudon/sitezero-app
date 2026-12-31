"use server";

import { redirect } from "next/navigation";
import { refresh, revalidateTag } from "next/cache";
import { adminLinkToken, endAdmin, getAdmin, isAdminEmail, logEvent } from "@/lib/admin";
import { button, h1, layout, liveEmail, p, sendEmail } from "@/lib/email";
import { finishDomainPurchase } from "@/lib/domain-purchase";
import { createCode, deleteCode, normalizeCode, plansLabel, replaceCode, setCodeActive, type NewCode } from "@/lib/discounts";
import { stopOutreach } from "@/lib/outreach";
import { cleanLink, parseAudience, sendCustomerMessage } from "@/lib/messages";
import { runReport } from "@/lib/ai-report";
import { isPlanId, PLANS, TEXTING_PLANS } from "@/lib/plans";
import { db, ensureManageToken, getOwnerEmail, getSiteForDashboard, siteTag, updateSite } from "@/lib/sites";
import { startTextingOnboarding } from "@/lib/texting";
import { syncLocationDetails } from "@/lib/ghl-api";
import { APP_ORIGIN, siteUrl } from "@/lib/urls";
import type { Site } from "@/lib/types";
import { hasAddon } from "@/lib/addons";
import { cleanConfig as cleanLogoConfig } from "@/lib/logo/builder";
import { deliverLogo } from "@/lib/logo/deliver";
import { drawLogo } from "@/lib/logo/draw";

export interface AdminActionState {
  ok: boolean;
  message: string;
}

const str = (v: FormDataEntryValue | null, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function requireAdmin(): Promise<string> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

async function siteBySlug(slug: string): Promise<Site | null> {
  const { data } = await db().from("sites").select("id").eq("slug", slug).maybeSingle();
  return data ? getSiteForDashboard(data.id) : null;
}

function bust(site: Pick<Site, "slug" | "customDomain">) {
  revalidateTag(siteTag(site.slug), { expire: 0 });
  if (site.customDomain) revalidateTag(`domain:${site.customDomain}`, { expire: 0 });
}

// ---- Sign-in -----------------------------------------------------------------

export async function requestAdminLink(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const email = str(form.get("email"), 200).toLowerCase();
  const done = { ok: true, message: "If that email is on the team list, a sign-in link is on its way. It works for 15 minutes." };
  if (!email || !isAdminEmail(email)) return done;
  const url = `${APP_ORIGIN}/admin/auth?t=${encodeURIComponent(adminLinkToken(email))}`;
  await sendEmail({
    to: email,
    tags: ["sitezero-team"],
    subject: "Your SiteZero admin sign-in link",
    html: layout({
      preheader: "Sign in to the SiteZero admin panel. The link works for 15 minutes.",
      body: h1("Sign in to SiteZero admin") + p("This link works for 15 minutes.") + button("Sign in", url) + p(`<span style="color:#64748B;font-size:13px;">Didn't ask for this? Ignore this email. Nobody can sign in without it.</span>`),
    }),
    text: `Sign in to SiteZero admin (works for 15 minutes): ${url}`,
  });
  return done;
}

export async function adminSignOut(): Promise<void> {
  await endAdmin();
  redirect("/admin/login");
}

// ---- To-do queue -------------------------------------------------------------

export async function markItem(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = str(form.get("id"), 60);
  const source = str(form.get("source"), 10);
  const reopen = form.get("reopen") === "1";
  const now = new Date().toISOString();
  if (source === "task") {
    const { data } = await db()
      .from("admin_tasks")
      .update(reopen ? { status: "open", done_at: null, done_by: null } : { status: "done", done_at: now, done_by: admin })
      .eq("id", id)
      .select("title,site_id,site_slug")
      .maybeSingle();
    if (data) await logEvent({ site: data.site_id ? { id: data.site_id, slug: data.site_slug } : null, kind: reopen ? "task_reopened" : "task_done", summary: `${reopen ? "Reopened" : "Done"}: ${data.title}`, actor: admin });
  } else if (source === "message") {
    const { data } = await db()
      .from("contact_messages")
      .update(reopen ? { handled_at: null, handled_by: null } : { handled_at: now, handled_by: admin })
      .eq("id", id)
      .select("topic,business,name")
      .maybeSingle();
    if (data) await logEvent({ kind: reopen ? "task_reopened" : "task_done", summary: `${reopen ? "Reopened" : "Handled"} message: ${data.topic} (${data.business ?? data.name})`, actor: admin });
  }
  refresh();
}

// ---- Site quick actions ------------------------------------------------------

const TEXTING = ["needs_info", "in_review", "approved", "rejected"] as const;
const TEXTING_LABEL: Record<(typeof TEXTING)[number], string> = {
  needs_info: "Needs details",
  in_review: "Waiting for approval",
  approved: "Approved",
  rejected: "Needs changes",
};

export async function setTexting(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const site = await siteBySlug(str(form.get("slug"), 100));
  if (!site) return { ok: false, message: "Site not found." };
  const status = str(form.get("status"), 20) as (typeof TEXTING)[number];
  if (!TEXTING.includes(status)) return { ok: false, message: "Choose a status." };
  const note = str(form.get("note"), 400);
  if (status === "rejected" && !note) return { ok: false, message: "Say what the owner needs to change. They'll see this note." };
  await updateSite(site.id, { content: { texting: { status, updatedAt: new Date().toISOString(), ...(note ? { note } : {}) } } });
  bust(site);
  await logEvent({ site, kind: "texting", summary: `Texting set to ${TEXTING_LABEL[status]}${note ? `: ${note}` : ""}`, actor: admin });
  refresh();
  return { ok: true, message: `Texting is now "${TEXTING_LABEL[status]}". The owner sees it on Plan & billing.` };
}

export async function retryDomain(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const site = await siteBySlug(str(form.get("slug"), 100));
  const p = site?.content.domainPurchase;
  if (!site || !p) return { ok: false, message: "No domain purchase on this site." };
  if (p.status === "registered") return { ok: false, message: `${p.domain} is already registered.` };
  if (p.status === "failed") await updateSite(site.id, { content: { domainPurchase: { ...p, status: "pending", error: undefined } } });
  const fresh = await getSiteForDashboard(site.id);
  const result = fresh ? await finishDomainPurchase(fresh) : "none";
  if (result === "registered") bust({ slug: site.slug, customDomain: p.domain });
  await logEvent({ site, kind: "domain_retry", summary: `Retried registering ${p.domain}: ${result}`, actor: admin });
  refresh();
  const msg: Record<string, string> = {
    registered: `${p.domain} is registered and connected. The owner got an email.`,
    failed: "It failed again. See the error on this page; register it by hand in Vercel or refund in Stripe.",
    unpaid: "Stripe shows this purchase as unpaid, so nothing was bought.",
    pending: "Still pending; try again in a minute.",
    none: "Nothing to retry.",
  };
  return { ok: result === "registered", message: msg[result] ?? result };
}

export async function backToPreview(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const site = await siteBySlug(str(form.get("slug"), 100));
  if (!site) return { ok: false, message: "Site not found." };
  if (form.get("confirm") !== "on") return { ok: false, message: "Tick the box to confirm. The site stops showing on its domain." };
  const { error } = await db().from("sites").update({ status: "preview", plan: null }).eq("id", site.id);
  if (error) return { ok: false, message: error.message };
  bust(site);
  await logEvent({ site, kind: "status", summary: `Put back to preview (was ${site.status}${site.plan ? `, ${site.plan}` : ""})`, actor: admin });
  refresh();
  return { ok: true, message: "Back to preview. Billing in GoHighLevel/Stripe is unchanged; cancel there if needed." };
}

export async function linkAccount(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const site = await siteBySlug(str(form.get("slug"), 100));
  if (!site) return { ok: false, message: "Site not found." };
  const locationId = str(form.get("locationId"), 60);
  const plan = str(form.get("plan"), 10);
  const email = str(form.get("email"), 200).toLowerCase();
  if (!/^[A-Za-z0-9]{10,40}$/.test(locationId)) return { ok: false, message: "Paste the GoHighLevel account ID (from the New account to link to-do)." };
  if (!isPlanId(plan)) return { ok: false, message: "Choose the plan they bought." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "Enter the owner's email." };
  const { data: other } = await db().from("sites").select("slug").eq("ghl_location_id", locationId).neq("id", site.id).maybeSingle();
  if (other) return { ok: false, message: `That account is already linked to ${other.slug}.` };

  const { error } = await db()
    .from("sites")
    .update({ status: "active", plan, ghl_location_id: locationId, owner_email: email, preview_expires_at: null })
    .eq("id", site.id);
  if (error) return { ok: false, message: error.message };
  bust(site);
  await stopOutreach(site.slug, "claimed");
  await logEvent({ site, kind: "link", summary: `Linked GoHighLevel account ${locationId} and went live on ${PLANS.find((x) => x.id === plan)?.name}`, actor: admin });

  const fresh = await getSiteForDashboard(site.id);
  if (fresh) await syncLocationDetails(fresh, siteUrl(fresh)).catch(() => null);
  if (fresh && form.get("welcome") === "on") {
    const token = await ensureManageToken(site.slug);
    await sendEmail(liveEmail({ to: email, business: fresh.business.name, siteUrl: siteUrl(fresh), manageUrl: token ? `${APP_ORIGIN}/manage/${site.slug}?t=${encodeURIComponent(token)}` : null, plan: fresh.plan }));
  }
  if (fresh && TEXTING_PLANS.includes(plan)) await startTextingOnboarding(fresh).catch(() => {});
  refresh();
  return { ok: true, message: `Live on ${PLANS.find((x) => x.id === plan)?.name}.${form.get("welcome") === "on" ? " Welcome email sent." : ""}` };
}

export async function addNote(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const site = await siteBySlug(str(form.get("slug"), 100));
  const note = str(form.get("note"), 1000);
  if (!site) return { ok: false, message: "Site not found." };
  if (!note) return { ok: false, message: "Write a note first." };
  await logEvent({ site, kind: "note", summary: `Note: ${note}`, actor: admin });
  refresh();
  return { ok: true, message: "Note added." };
}

// ---- Discount codes ------------------------------------------------------------

/** Reads the create/edit code form. */
function parseCodeForm(form: FormData): { ok: true; data: NewCode } | { ok: false; message: string } {
  const code = normalizeCode(form.get("code"));
  if (!code) return { ok: false, message: "Use 2 to 40 letters, numbers, dashes or underscores for the code." };
  const kind = form.get("kind") === "amount" ? "amount" : "percent";
  const value = Number(str(form.get("value"), 10));
  if (!Number.isFinite(value) || value <= 0) return { ok: false, message: "Enter how much the code takes off." };
  if (kind === "percent" && (value > 100 || !Number.isInteger(value))) return { ok: false, message: "A percent off is a whole number from 1 to 100." };
  if (kind === "amount" && value > 5000) return { ok: false, message: "That dollar amount looks too high." };
  const duration = form.get("duration") === "forever" ? "forever" : form.get("duration") === "repeating" ? "repeating" : "once";
  const months = Number(str(form.get("months"), 3) || "0");
  if (duration === "repeating" && (!Number.isInteger(months) || months < 1 || months > 36)) return { ok: false, message: "Enter 1 to 36 months." };
  const max = str(form.get("max"), 6);
  const maxRedemptions = max ? Number(max) : undefined;
  if (maxRedemptions !== undefined && (!Number.isInteger(maxRedemptions) || maxRedemptions < 1)) return { ok: false, message: "The use limit is a whole number, or leave it blank." };
  const expires = str(form.get("expires"), 10);
  // The code stops working at the end of that day, Eastern time.
  const expiresAt = expires ? new Date(`${expires}T23:59:59-05:00`) : undefined;
  if (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() < Date.now())) return { ok: false, message: "Pick an end date in the future, or leave it blank." };
  const plans = form.getAll("plans").map(String).filter(isPlanId);
  if (!plans.length) return { ok: false, message: "Pick at least one plan the code works on." };
  return {
    ok: true,
    data: {
      code,
      kind,
      value,
      duration,
      months: duration === "repeating" ? months : undefined,
      plansOnly: form.get("plansOnly") === "on",
      plans,
      maxRedemptions,
      expiresAt,
      firstTimeOnly: form.get("firstTime") === "on",
    },
  };
}

export async function createDiscountCode(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const parsed = parseCodeForm(form);
  if (!parsed.ok) return parsed;
  const { code } = parsed.data;
  const res = await createCode(parsed.data);
  if (!res.ok) return { ok: false, message: res.error };
  await logEvent({ kind: "discount", summary: `Created discount code ${code}: ${res.data.label}${res.data.plans ? ` (${plansLabel(res.data.plans)})` : ""}`, actor: admin });
  refresh();
  return { ok: true, message: `${code} is ready: ${res.data.label}. Share mysitezero.com/?code=${code}` };
}

export async function editDiscountCode(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const id = str(form.get("id"), 100);
  const was = str(form.get("was"), 40);
  if (!id.startsWith("promo_")) return { ok: false, message: "Unknown code." };
  const parsed = parseCodeForm(form);
  if (!parsed.ok) return parsed;
  const res = await replaceCode(id, parsed.data);
  if (!res.ok) return { ok: false, message: res.error };
  const { code } = parsed.data;
  await logEvent({
    kind: "discount",
    summary: `Edited discount code ${was}${code !== was ? ` (now ${code})` : ""}: ${res.data.label}${res.data.plans ? ` (${plansLabel(res.data.plans)})` : ""}`,
    actor: admin,
  });
  refresh();
  return { ok: true, message: `Saved. ${code} is now ${res.data.label}.${code !== was ? ` ${was} no longer works.` : ""}` };
}

export async function deleteDiscountCode(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const id = str(form.get("id"), 100);
  if (!id.startsWith("promo_")) return { ok: false, message: "Unknown code." };
  if (form.get("confirm") !== "on") return { ok: false, message: "Tick the box to confirm." };
  const res = await deleteCode(id);
  if (!res.ok) return { ok: false, message: res.error };
  await logEvent({ kind: "discount", summary: `Deleted discount code ${res.data.code}`, actor: admin });
  refresh();
  return { ok: true, message: `${res.data.code} is deleted.` };
}

export async function toggleDiscountCode(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const id = str(form.get("id"), 100);
  const code = str(form.get("code"), 40);
  const active = form.get("active") === "true";
  if (!id.startsWith("promo_")) return { ok: false, message: "Unknown code." };
  const res = await setCodeActive(id, active);
  if (!res.ok) return { ok: false, message: res.error };
  await logEvent({ kind: "discount", summary: `${active ? "Turned on" : "Turned off"} discount code ${code}`, actor: admin });
  refresh();
  return { ok: true, message: active ? `${code} works again.` : `${code} is turned off. Checkouts already paid keep their discount.` };
}

// ---- Messages to customers ---------------------------------------------------------

export async function sendMessageToCustomers(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const title = str(form.get("title"), 120);
  const body = str(form.get("body"), 4000);
  const linkRaw = str(form.get("linkUrl"), 500);
  const linkLabel = str(form.get("linkLabel"), 40);
  if (!title || !body) return { ok: false, message: "Add a title and a message." };
  const linkUrl = linkRaw ? cleanLink(linkRaw) : null;
  if (linkRaw && !linkUrl) return { ok: false, message: "The button link must be a dashboard page like /dashboard/plan or a full https:// address." };
  if (linkUrl && !linkLabel) return { ok: false, message: "Add the words for the button." };
  if (form.get("confirm") !== "on") return { ok: false, message: "Tick the box to confirm who gets this message." };
  const audience = parseAudience((k) => form.getAll(k).map(String));
  try {
    const sent = await sendCustomerMessage({ title, body, linkUrl, linkLabel: linkUrl ? linkLabel : null, audience, sentBy: admin });
    if (!sent) return { ok: false, message: "No customers match these filters, so nothing was sent." };
    await logEvent({ kind: "customer_message", summary: `Message "${title}" sent to ${sent} ${sent === 1 ? "customer" : "customers"}`, actor: admin });
    refresh();
    return { ok: true, message: `Sent to ${sent} ${sent === 1 ? "customer" : "customers"}. It's in their dashboard inbox now.` };
  } catch (e) {
    return { ok: false, message: `Couldn't send: ${e instanceof Error ? e.message : "unknown error"}` };
  }
}

// ---- Site + AI setup -----------------------------------------------------------------

const AI_NEWS = {
  receptionistLiveAt: {
    title: "Your AI receptionist is answering calls",
    body: "Your AI receptionist is set up and answering the calls you can't get to. You'll find those calls in the SiteZero app.\n\nIf anything about how it answers should change, reply through Help & chat and we'll adjust it.",
  },
  firstReportAt: {
    title: "Your first AI visibility report is ready",
    body: "Your first AI visibility report is in. It shows how ChatGPT, Gemini and Perplexity answer when someone asks for your trade in your town.\n\nWe'll send a new one each month.",
  },
} as const;

export async function setAiSetup(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const site = await siteBySlug(str(form.get("slug"), 100));
  if (!site) return { ok: false, message: "Site not found." };
  const now = new Date().toISOString();
  const was = site.content.ai ?? {};
  const next = {
    receptionistLiveAt: form.get("receptionist") === "on" ? (was.receptionistLiveAt ?? now) : undefined,
    firstReportAt: form.get("report") === "on" ? (was.firstReportAt ?? now) : undefined,
  };
  await updateSite(site.id, { content: { ai: next } });
  const turnedOn = (Object.keys(AI_NEWS) as (keyof typeof AI_NEWS)[]).filter((k) => next[k] && !was[k]);
  let told = 0;
  if (form.get("tell") === "on") {
    for (const k of turnedOn) {
      told += await sendCustomerMessage({
        ...AI_NEWS[k],
        linkUrl: null,
        linkLabel: null,
        audience: { plans: [], trades: [], states: [], site: site.slug },
        sentBy: admin,
      }).catch(() => 0);
    }
  }
  await logEvent({ site, kind: "ai_setup", summary: `AI setup: receptionist ${next.receptionistLiveAt ? "live" : "not live"}, first report ${next.firstReportAt ? "sent" : "not sent"}`, actor: admin });
  refresh();
  return { ok: true, message: `Saved.${told ? ` The owner has ${told === 1 ? "a message" : "2 messages"} in their inbox.` : ""}` };
}

// ---- AI visibility report ---------------------------------------------------------------

export async function runAiReport(_prev: AdminActionState | null, form: FormData): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const site = await siteBySlug(str(form.get("slug"), 100));
  if (!site) return { ok: false, message: "Site not found." };
  const kind = form.get("kind") === "teaser" ? "teaser" : "full";
  try {
    const r = await runReport(site.id, kind, { notify: form.get("notify") === "on", by: admin });
    await logEvent({ site, kind: "ai_report", summary: `AI ${kind === "full" ? "report" : "teaser"} ${r.status}${r.summary ? `: named in ${r.summary.mentioned} of ${r.summary.total} answers` : ""}`, actor: admin });
    refresh();
    if (r.status === "failed") return { ok: false, message: "Every question failed. See the report below for the errors." };
    const failed = r.answers.filter((a) => !a.ok).length;
    return { ok: true, message: `Done: named in ${r.summary?.mentioned} of ${r.summary?.total} answers.${failed ? ` ${failed} questions failed.` : ""}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Couldn't run the report." };
  }
}

// ---- Logo studio (designer handoff) -----------------------------------------

/** Draws a logo from the studio's settings (preview only). */
export async function studioPreview(raw: unknown): Promise<{ svg?: string; error?: string }> {
  await requireAdmin();
  const config = cleanLogoConfig(raw);
  if (!config) return { error: "Check the name and colors." };
  return { svg: drawLogo(config).svg };
}

/** Delivers the studio's logo to the site (and the brand kit, if they bought it). */
export async function studioDeliver(slug: string, raw: unknown): Promise<{ ok: boolean; message: string }> {
  const admin = await requireAdmin();
  const site = await siteBySlug(slug);
  if (!site) return { ok: false, message: "Site not found." };
  const config = cleanLogoConfig(raw);
  if (!config) return { ok: false, message: "Check the name and colors." };
  const kit = hasAddon(site, "brand_kit");
  if (!kit && !hasAddon(site, "logo")) return { ok: false, message: "They haven't bought the logo or brand kit." };
  await deliverLogo(site, config, kit);
  await logEvent({ site, kind: "addon", summary: `Logo delivered by ${admin}${kit ? " with brand kit" : ""}`, actor: "team" });
  const email = await getOwnerEmail(site.id);
  if (email) {
    const url = kit ? "https://mysitezero.com/dashboard/brand-kit" : "https://mysitezero.com/dashboard/addons/logo";
    await sendEmail({
      to: email,
      tags: ["sitezero-customer"],
      subject: kit ? "Your brand kit is ready" : "Your new logo is ready",
      html: layout({ preheader: "Your logo is on your website now.", body: h1(kit ? "Your brand kit is ready" : "Your new logo is ready") + p("Your logo is on your website now, and every file is ready to download.") + button(kit ? "Open your brand kit" : "Get your logo files", url) }),
      text: `Your logo is on your website now, and every file is ready to download.\n\n${url}`,
    }).catch((err) => console.error("studio email:", err));
  }
  return { ok: true, message: "Delivered. It's on their site and they've been emailed." };
}
