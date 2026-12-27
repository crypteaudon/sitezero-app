"use client";

import { useActionState } from "react";
import { submitTextingDetails, type ActionState } from "../actions";
import { btn } from "./ui";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";

export type TextingStatus = "needs_info" | "in_review" | "approved" | "rejected";

export interface TextingDefaults {
  legalName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
}

const STATUS: Record<TextingStatus, { label: string; tone: string; body: string }> = {
  needs_info: {
    label: "Needs your details",
    tone: "bg-[#FDF1E3] text-warning",
    body: "Phone carriers require every business that texts customers to register first. Send us the details below and we'll handle the rest.",
  },
  in_review: {
    label: "Waiting for approval",
    tone: "bg-sky text-electric-deep",
    body: "We've got your details and submitted your registration. Carriers usually approve within a few business days. Until then, missed-call text back, review texts and photo texting stay off.",
  },
  approved: {
    label: "Approved",
    tone: "bg-[#E6F6EF] text-success",
    body: "Your number can text. Missed-call text back, review requests and photo texting are on.",
  },
  rejected: {
    label: "Needs changes",
    tone: "bg-[#FDE8E8] text-danger",
    body: "The carriers asked for changes. Check the details below and send them again, or chat with us.",
  },
};

/** Texting approval (A2P 10DLC): status, plus the business details form while we need them. */
export function TextingSetup({ status, note, defaults }: { status: TextingStatus; note?: string; defaults: TextingDefaults }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(submitTextingDetails, { status: "idle" });
  const shown: TextingStatus = state.status === "saved" ? "in_review" : status;
  const info = STATUS[shown];
  const showForm = shown === "needs_info" || shown === "rejected";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-extrabold">Texting setup</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${info.tone}`}>{info.label}</span>
      </div>
      <p className="max-w-2xl text-muted">{info.body}</p>
      {note && shown === "rejected" && <p className="font-semibold text-danger">{note}</p>}
      {state.status === "saved" && <p role="status" className="font-semibold text-success">{state.message}</p>}
      {showForm && (
        <form action={action} className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-bold">Legal business name</span>
              <input name="legalName" required defaultValue={defaults.legalName} placeholder="As it appears on your tax documents" className={field} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">Business type</span>
              <select name="businessType" required defaultValue="llc" className={field}>
                <option value="llc">LLC</option>
                <option value="corporation">Corporation</option>
                <option value="partnership">Partnership</option>
                <option value="sole_proprietor">Sole proprietor (no EIN)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">EIN (federal tax ID)</span>
              <input name="ein" inputMode="numeric" placeholder="12-3456789 (skip if sole proprietor)" autoComplete="off" className={field} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">Your first name</span>
              <input name="contactFirst" required autoComplete="given-name" className={field} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">Your last name</span>
              <input name="contactLast" required autoComplete="family-name" className={field} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">Email</span>
              <input name="contactEmail" type="email" required defaultValue={defaults.email} autoComplete="email" className={field} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-bold">Mobile number</span>
              <input name="contactPhone" type="tel" required defaultValue={defaults.phone} autoComplete="tel" className={field} />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="font-bold">Business address</span>
              <input name="street" required defaultValue={defaults.street} autoComplete="street-address" placeholder="Street" className={field} />
            </label>
            <input name="city" required defaultValue={defaults.city} autoComplete="address-level2" placeholder="City" className={field} />
            <div className="grid grid-cols-2 gap-3">
              <input name="state" required maxLength={2} defaultValue={defaults.state} autoComplete="address-level1" placeholder="State" className={field} />
              <input name="zip" required inputMode="numeric" defaultValue={defaults.zip} autoComplete="postal-code" placeholder="ZIP" className={field} />
            </div>
          </div>
          <p className="text-sm text-muted">
            Sole proprietors get a one-time code by text to confirm the mobile number. Carriers charge a one-time registration fee (about $24) and a small monthly fee; we pass these through at cost.
          </p>
          {state.status === "error" && <p role="alert" className="font-semibold text-danger">{state.message}</p>}
          <div>
            <button type="submit" disabled={pending} className={btn.primary}>
              {pending ? "Sending…" : "Send for approval"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
