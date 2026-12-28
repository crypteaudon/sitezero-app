"use client";

import { useActionState } from "react";
import { FormTimer } from "../_components/FormTimer";
import { requestAudit, type FormState } from "../contact/actions";

const field =
  "w-full rounded-xl border-2 border-line bg-surface px-4 py-3.5 text-lg text-navy focus:border-electric focus:bg-white focus:outline-none";

export function AuditForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestAudit, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div role="status" className="rounded-2xl bg-sky p-6 text-lg font-semibold text-navy">
        {state.message}
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      <FormTimer />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      <label className="grid gap-1.5 font-semibold">
        Your website
        <input name="website" required inputMode="url" autoComplete="url" placeholder="yourbusiness.com" className={field} />
      </label>
      <label className="grid gap-1.5 font-semibold">
        Where should we send your audit?
        <input name="email" type="email" required autoComplete="email" placeholder="you@yourbusiness.com" className={field} />
      </label>
      {state.status === "error" && (
        <p role="alert" className="font-semibold text-warning">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="rounded-xl bg-electric px-6 py-4 text-lg font-bold text-white hover:bg-electric-deep disabled:opacity-60">
        {pending ? "Sending…" : "Get my free audit"}
      </button>
    </form>
  );
}
