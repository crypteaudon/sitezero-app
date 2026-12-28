"use client";

import { useActionState } from "react";
import { FormTimer } from "./FormTimer";
import { TOPICS } from "@/lib/marketing";
import { sendContact, type FormState } from "../contact/actions";

const field =
  "w-full rounded-xl border-2 border-line bg-surface px-4 py-3 text-base font-normal text-navy focus:border-electric focus:bg-white focus:outline-none";

export function ContactForm({ defaultTopic = "question", compact = false, source = "contact" }: { defaultTopic?: string; compact?: boolean; source?: "contact" | "chat" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendContact, { status: "idle" });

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
      <input type="hidden" name="source" value={source} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      <div className={compact ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
        <label className="grid gap-1.5 text-sm font-semibold">
          Name
          <input name="name" required autoComplete="name" className={field} />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Email
          <input name="email" type="email" required autoComplete="email" className={field} />
        </label>
      </div>
      {!compact && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-semibold">
            Business name <span className="font-normal text-muted">(optional)</span>
            <input name="business" autoComplete="organization" className={field} />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            What&apos;s this about?
            <select name="topic" defaultValue={defaultTopic in TOPICS ? defaultTopic : "question"} className={field}>
              {Object.entries(TOPICS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <label className="grid gap-1.5 text-sm font-semibold">
        Message
        <textarea name="message" required rows={compact ? 3 : 5} className={field} />
      </label>
      {state.status === "error" && (
        <p role="alert" className="font-semibold text-warning">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="rounded-xl bg-electric px-6 py-4 text-lg font-bold text-white hover:bg-electric-deep disabled:opacity-60">
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
