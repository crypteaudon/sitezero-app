import "server-only";
import { companyToken, locationToken } from "./ghl-oauth";
import type { Site } from "./types";

/**
 * Calls into GoHighLevel through the SiteZero Marketplace app (see ghl-oauth.ts):
 * contacts and inbox messages for website requests, calendar events for the dashboard, the
 * account's business details, and SaaS plan state. Every helper returns null/false instead of
 * throwing when the app isn't connected or GoHighLevel refuses, so callers can carry on.
 */
const API = "https://services.leadconnectorhq.com";

type Auth = { kind: "location"; locationId: string } | { kind: "agency" };

export interface GhlResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

export async function ghl<T = unknown>(auth: Auth, path: string, init: { method?: string; body?: unknown; version?: string } = {}): Promise<GhlResult<T>> {
  let token: string | null = null;
  let companyId: string | null = null;
  try {
    if (auth.kind === "location") token = await locationToken(auth.locationId);
    else {
      const c = await companyToken();
      token = c?.token ?? null;
      companyId = c?.companyId ?? null;
    }
  } catch (err) {
    return { ok: false, status: 0, data: null, error: String(err) };
  }
  if (!token) return { ok: false, status: 0, data: null, error: "GoHighLevel app not connected" };
  const url = `${API}${path.replace("{companyId}", companyId ?? "")}`;
  try {
    const res = await fetch(url, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Version: init.version ?? "2021-07-28",
        Accept: "application/json",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    let data: T | null = null;
    try {
      data = text ? (JSON.parse(text) as T) : null;
    } catch {
      data = text as unknown as T;
    }
    if (!res.ok) return { ok: false, status: res.status, data, error: text.slice(0, 300) };
    return { ok: true, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: null, error: String(err) };
  }
}

export const agencyCompanyId = async () => (await companyToken().catch(() => null))?.companyId ?? null;

// ---------------------------------------------------------------------------
// Website requests → contact + inbox message
// ---------------------------------------------------------------------------

export interface LeadForGhl {
  name: string;
  phone: string;
  service?: string | null;
  budget?: string | null;
  message?: string | null;
  page?: string | null;
}

export function leadText(l: LeadForGhl): string {
  return [
    "New request from your website",
    l.service ? `Service: ${l.service}` : null,
    l.budget ? `Budget: ${l.budget}` : null,
    l.message ? `Message: ${l.message}` : null,
    l.page ? `Page: ${l.page}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Adds the request as a contact in the owner's account and puts it in their inbox. */
export async function pushLeadToGhl(locationId: string, l: LeadForGhl): Promise<{ contactId: string | null; messaged: boolean; error?: string }> {
  const [firstName, ...rest] = l.name.trim().split(/\s+/);
  const contact = await ghl<{ contact?: { id: string } }>({ kind: "location", locationId }, "/contacts/upsert", {
    method: "POST",
    body: { locationId, firstName, lastName: rest.join(" ") || undefined, name: l.name.trim(), phone: l.phone, source: "Website request", tags: ["website request"] },
  });
  const contactId = contact.data?.contact?.id ?? null;
  if (!contactId) return { contactId: null, messaged: false, error: contact.error };

  const message = leadText(l);
  // A form submission in the inbox; fall back to an inbound text from the customer's number.
  for (const type of ["FORM_SUBMISSION", "SMS"]) {
    const res = await ghl({ kind: "location", locationId }, "/conversations/messages/inbound", {
      method: "POST",
      version: "2021-04-15",
      body: { type, contactId, message, direction: "inbound" },
    });
    if (res.ok) return { contactId, messaged: true };
    if (type === "SMS") return { contactId, messaged: false, error: res.error };
  }
  return { contactId, messaged: false };
}

// ---------------------------------------------------------------------------
// Appointments for the dashboard
// ---------------------------------------------------------------------------

export interface Appointment {
  id: string;
  title: string;
  start: string;
  end?: string;
  status?: string;
  contactId?: string;
}

interface RawEvent {
  id: string;
  title?: string;
  startTime: string;
  endTime?: string;
  appointmentStatus?: string;
  status?: string;
  contactId?: string;
  deleted?: boolean;
}

/** Appointments from about now through the next `days` days, across the account's calendars. */
export async function upcomingAppointments(locationId: string, days = 7): Promise<Appointment[] | null> {
  const cals = await ghl<{ calendars?: { id: string; isActive?: boolean }[] }>({ kind: "location", locationId }, `/calendars/?locationId=${locationId}`, { version: "2021-04-15" });
  if (!cals.ok) return null;
  // From an hour ago, so a job that's underway still shows.
  const start = new Date(Date.now() - 3600_000);
  const end = new Date(Date.now() + days * 86400_000);
  const out: Appointment[] = [];
  for (const cal of (cals.data?.calendars ?? []).filter((c) => c.isActive !== false).slice(0, 10)) {
    const ev = await ghl<{ events?: RawEvent[] }>(
      { kind: "location", locationId },
      `/calendars/events?locationId=${locationId}&calendarId=${cal.id}&startTime=${start.getTime()}&endTime=${end.getTime()}`,
      { version: "2021-04-15" },
    );
    for (const e of ev.data?.events ?? []) {
      const status = e.appointmentStatus ?? e.status;
      if (e.deleted || status === "cancelled" || status === "invalid") continue;
      out.push({ id: e.id, title: e.title || "Appointment", start: e.startTime, end: e.endTime, status, contactId: e.contactId });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

// ---------------------------------------------------------------------------
// Business details on the account
// ---------------------------------------------------------------------------

const TIMEZONES: Record<string, string> = {
  CT: "America/New_York", DE: "America/New_York", DC: "America/New_York", FL: "America/New_York", GA: "America/New_York", ME: "America/New_York",
  MD: "America/New_York", MA: "America/New_York", NH: "America/New_York", NJ: "America/New_York", NY: "America/New_York", NC: "America/New_York",
  OH: "America/New_York", PA: "America/New_York", RI: "America/New_York", SC: "America/New_York", VT: "America/New_York", VA: "America/New_York",
  WV: "America/New_York", MI: "America/Detroit", IN: "America/Indiana/Indianapolis", KY: "America/New_York",
  AL: "America/Chicago", AR: "America/Chicago", IL: "America/Chicago", IA: "America/Chicago", KS: "America/Chicago", LA: "America/Chicago",
  MN: "America/Chicago", MS: "America/Chicago", MO: "America/Chicago", NE: "America/Chicago", ND: "America/Chicago", OK: "America/Chicago",
  SD: "America/Chicago", TN: "America/Chicago", TX: "America/Chicago", WI: "America/Chicago",
  AZ: "America/Phoenix", CO: "America/Denver", ID: "America/Boise", MT: "America/Denver", NM: "America/Denver", UT: "America/Denver", WY: "America/Denver",
  CA: "America/Los_Angeles", NV: "America/Los_Angeles", OR: "America/Los_Angeles", WA: "America/Los_Angeles",
  AK: "America/Anchorage", HI: "Pacific/Honolulu",
};

/** The IANA time zone for a US state code (Eastern when unknown). */
export const timezoneFor = (state?: string | null) => (state && TIMEZONES[state.trim().toUpperCase()]) || "America/New_York";

/** Fills the account's business name, phone, address, time zone and website from the site. */
export async function syncLocationDetails(site: Site, websiteUrl: string): Promise<GhlResult<unknown>> {
  if (!site.ghlLocationId) return { ok: false, status: 0, data: null, error: "no account linked" };
  const b = site.business;
  const state = b.region?.trim().toUpperCase();
  const body: Record<string, unknown> = {
    name: b.name,
    ...(b.phone ? { phone: b.phone } : {}),
    ...(b.street ? { address: b.street } : {}),
    ...(b.city ? { city: b.city } : {}),
    ...(state ? { state } : {}),
    ...(b.postalCode ? { postalCode: b.postalCode } : {}),
    country: "US",
    website: websiteUrl,
    ...(state && TIMEZONES[state] ? { timezone: TIMEZONES[state] } : {}),
    companyId: (await agencyCompanyId()) ?? undefined,
  };
  return ghl({ kind: "agency" }, `/locations/${site.ghlLocationId}`, { method: "PUT", body });
}

// ---------------------------------------------------------------------------
// SaaS plan
// ---------------------------------------------------------------------------

export async function saasSubscription(locationId: string): Promise<GhlResult<Record<string, unknown>>> {
  return ghl({ kind: "agency" }, `/saas/get-saas-subscription/${locationId}?companyId={companyId}`, { version: "2021-04-15" });
}

/** Asks GoHighLevel to re-read the account's Stripe subscription (after a plan change). */
export async function refreshSaasSubscription(locationId: string, subscriptionId: string, customerId: string): Promise<GhlResult<unknown>> {
  const companyId = await agencyCompanyId();
  return ghl({ kind: "agency" }, `/saas/update-saas-subscription/${locationId}`, {
    method: "PUT",
    version: "2021-04-15",
    body: { subscriptionId, customerId, companyId },
  });
}

export async function agencyPlans(): Promise<GhlResult<unknown>> {
  return ghl({ kind: "agency" }, `/saas/agency-plans/{companyId}`, { version: "2021-04-15" });
}

// ---------------------------------------------------------------------------
// Online booking
// ---------------------------------------------------------------------------

export interface BookingCalendar {
  id: string;
  name: string;
  url: string;
}

interface RawCalendar {
  id: string;
  name?: string;
  isActive?: boolean;
  calendarType?: string;
  widgetSlug?: string;
}

/** GoHighLevel's public booking page for a calendar (works without the owner's domain). */
export const bookingPageUrl = (calendarId: string) => `https://api.leadconnectorhq.com/widget/booking/${calendarId}`;

/**
 * The calendar the website's "Book an estimate" button should open: one named for estimates or
 * quotes if there is one, then a shared booking calendar, then the owner's personal calendar.
 */
export async function bookingCalendar(locationId: string): Promise<BookingCalendar | null> {
  const res = await ghl<{ calendars?: RawCalendar[] }>({ kind: "location", locationId }, `/calendars/?locationId=${locationId}`, { version: "2021-04-15" });
  const cals = (res.data?.calendars ?? []).filter((c) => c.isActive !== false);
  if (!cals.length) return null;
  const score = (c: RawCalendar) =>
    (/estimate|quote|consult|inspection|assessment/i.test(c.name ?? "") ? 0 : 10) + (c.calendarType === "personal" ? 5 : 0);
  const pick = [...cals].sort((a, b) => score(a) - score(b))[0];
  return { id: pick.id, name: pick.name ?? "Calendar", url: bookingPageUrl(pick.id) };
}
