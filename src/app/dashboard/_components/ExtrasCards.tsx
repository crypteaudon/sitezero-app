"use client";

import { useActionState, useState, useTransition } from "react";
import { savePhotoPhones, setSpanish, type ActionState } from "../actions";
import { btn } from "./ui";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";
const card = "rounded-[20px] border border-line bg-white p-6 shadow-[0_1px_2px_rgba(11,27,63,.06),0_8px_24px_rgba(11,27,63,.08)] md:p-8";

/** Owner lists the mobile numbers they'll text photos from. */
export function PhotoTexting({ phones, connected }: { phones: string[]; connected: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(savePhotoPhones, { status: "idle" });
  return (
    <section className={card}>
      <h2 className="text-xl font-extrabold">Text photos to your site</h2>
      <p className="mt-1 text-muted">
        Snap a finished job and text it to your SiteZero business number. It shows up on your site within a minute, ahead of any sample photos. Only texts from the numbers below are used.
      </p>
      {!connected && <p className="mt-3 rounded-xl bg-sky px-4 py-3 text-sm font-semibold text-electric-deep">Photo texting starts once your site is live and your number is approved for texting (see Plan & billing → Texting setup). Until then, add photos on the Website page.</p>}
      <form action={action} className="mt-5 flex flex-col gap-3">
        <label htmlFor="photo-phones" className="font-bold">Your mobile numbers (up to 3)</label>
        <textarea id="photo-phones" name="phones" rows={2} defaultValue={phones.join("\n")} placeholder="(770) 555-0199" className={field} />
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending} className={btn.primary}>
            {pending ? "Saving…" : "Save numbers"}
          </button>
          <p role="status" aria-live="polite" className={`text-sm ${state.status === "error" ? "font-semibold text-danger" : "text-muted"}`}>
            {state.message}
          </p>
        </div>
      </form>
    </section>
  );
}

/** Adds or removes the "Hablamos español" section. */
export function SpanishToggle({ on, updatedAt }: { on: boolean; updatedAt?: string }) {
  const [enabled, setEnabled] = useState(on);
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [pending, start] = useTransition();
  const toggle = () =>
    start(async () => {
      const r = await setSpanish(!enabled);
      setState(r);
      if (r.status === "saved") setEnabled(!enabled);
    });
  return (
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="text-xl font-extrabold">Spanish section</h2>
          <p className="mt-1 text-muted">
            Adds a &ldquo;Hablamos español&rdquo; badge and a section in Spanish with your services and about text, translated from your English. It updates when you save changes above.
          </p>
          {enabled && updatedAt && <p className="mt-2 text-sm text-muted">Last translated {new Date(updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.</p>}
        </div>
        <button type="button" onClick={toggle} disabled={pending} className={enabled ? btn.secondary : btn.primary}>
          {pending ? (enabled ? "Removing…" : "Translating…") : enabled ? "Remove Spanish section" : "Add Spanish section"}
        </button>
      </div>
      <p role="status" aria-live="polite" className={`mt-3 text-sm ${state.status === "error" ? "font-semibold text-danger" : "text-muted"}`}>
        {state.message}
      </p>
    </section>
  );
}
