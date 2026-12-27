import "server-only";
import { notifyTeam } from "./admin";
import { db, updateSite } from "./sites";
import type { Site } from "./types";

/**
 * Texting approval (A2P 10DLC). The owner gives us their business details on the dashboard; we
 * submit the registration in their sub-account's Trust Center; carriers usually approve within a
 * few business days. Status is set by the team for now (Supabase: sites.content.texting).
 */
export interface TextingDetails {
  legalName: string;
  businessType: "llc" | "corporation" | "partnership" | "sole_proprietor";
  ein?: string;
  contactFirst: string;
  contactLast: string;
  contactEmail: string;
  contactPhone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
}

export const BUSINESS_TYPES: { value: TextingDetails["businessType"]; label: string }[] = [
  { value: "llc", label: "LLC" },
  { value: "corporation", label: "Corporation" },
  { value: "partnership", label: "Partnership" },
  { value: "sole_proprietor", label: "Sole proprietor (no EIN)" },
];

export function validTexting(d: TextingDetails): string | null {
  for (const k of ["legalName", "contactFirst", "contactLast", "contactEmail", "contactPhone", "street", "city", "state", "zip"] as const) {
    if (!d[k]?.trim()) return "Fill in every field.";
  }
  if (!BUSINESS_TYPES.some((t) => t.value === d.businessType)) return "Pick your business type.";
  if (d.businessType !== "sole_proprietor" && !/^\d{2}-?\d{7}$/.test(d.ein ?? "")) return "Enter your 9-digit EIN, like 12-3456789.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contactEmail)) return "Enter a valid email.";
  if (!/^\+1\d{10}$/.test(d.contactPhone)) return "Enter a valid US mobile number.";
  if (!/^[A-Z]{2}$/.test(d.state)) return "Use the 2-letter state, like GA.";
  if (!/^\d{5}(-\d{4})?$/.test(d.zip)) return "Enter a 5-digit ZIP code.";
  return null;
}

export async function saveTextingDetails(site: Site, d: TextingDetails): Promise<void> {
  const { error } = await db()
    .from("texting_registrations")
    .upsert({
      site_id: site.id,
      legal_name: d.legalName,
      business_type: d.businessType,
      ein: d.businessType === "sole_proprietor" ? null : (d.ein ?? "").replace(/^(\d{2})-?(\d{7})$/, "$1-$2"),
      contact_first: d.contactFirst,
      contact_last: d.contactLast,
      contact_email: d.contactEmail,
      contact_phone: d.contactPhone,
      street: d.street,
      city: d.city,
      state: d.state,
      zip: d.zip,
      submitted_at: new Date().toISOString(),
    });
  if (error) throw new Error(`Saving texting details failed: ${error.message}`);
  await updateSite(site.id, { content: { texting: { status: "in_review", updatedAt: new Date().toISOString() } } });
  // The EIN stays out of email; the team opens the row in Supabase.
  await notifyTeam({
    kind: "texting_submit",
    site,
    title: `Submit texting registration for ${site.business.name}`,
    lines: [
      `${site.business.name} sent its business details for texting approval (A2P 10DLC).`,
      `Business type: ${BUSINESS_TYPES.find((t) => t.value === d.businessType)?.label}. Details: admin panel → ${site.slug} → Texting details.`,
      `Submit it in their sub-account (${site.ghlLocationId ?? "not linked yet"}): Settings → Phone Numbers → Trust Center. Low-volume brand, fee about $24 one-time.`,
      "When carriers approve, mark it approved on the site's admin page.",
    ],
  });
}

/** On go-live for plans that text: ask the owner for details and tell the team. */
export async function startTextingOnboarding(site: Site): Promise<void> {
  if (site.content.texting) return;
  await updateSite(site.id, { content: { texting: { status: "needs_info", updatedAt: new Date().toISOString() } } });
  await notifyTeam({
    kind: "texting_start",
    site,
    title: `Texting setup to start: ${site.business.name}`,
    lines: [
      `${site.business.name} is live on a plan that texts (missed-call text back, review requests).`,
      "1. Add a local phone number to their sub-account.",
      "2. They'll send their business details from the dashboard (Plan & billing → Texting setup); you'll get a to-do to submit the registration.",
    ],
  });
}
