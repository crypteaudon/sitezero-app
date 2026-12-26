"use client";

import { useActionState, useState } from "react";
import { requestCustomDesign, type ActionState } from "../actions";

const field = "w-full rounded-xl border-2 border-white/15 bg-white/10 px-4 py-3 text-base text-white placeholder:text-[#9DB4E8] focus:border-volt focus:outline-none";

/** Upsell: ask us for a design made just for their business. Sent to our inbox for a quote. */
export function CustomDesign({ phone }: { phone?: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(requestCustomDesign, { status: "idle" });

  if (state.status === "saved") {
    return (
      <p role="status" className="text-lg font-semibold text-volt">
        {state.message}
      </p>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center rounded-xl bg-white px-6 font-bold text-navy hover:bg-sky">
        Request a custom design
      </button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label htmlFor="cd-ideas" className="mb-1.5 block font-bold">What would you like?</label>
        <textarea id="cd-ideas" name="ideas" required rows={4} maxLength={3000} placeholder="The feel you're after, pages you need, anything your current design doesn't do." className={field} />
      </div>
      <div>
        <label htmlFor="cd-examples" className="mb-1.5 block font-bold">Websites you like (optional)</label>
        <textarea id="cd-examples" name="examples" rows={2} maxLength={1000} placeholder="Paste a link or two" className={field} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cd-email" className="mb-1.5 block font-bold">Email</label>
          <input id="cd-email" name="email" type="email" required autoComplete="email" className={field} />
        </div>
        <div>
          <label htmlFor="cd-phone" className="mb-1.5 block font-bold">Phone (optional)</label>
          <input id="cd-phone" name="phone" type="tel" defaultValue={phone} autoComplete="tel" className={field} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center rounded-xl bg-white px-6 font-bold text-navy hover:bg-sky disabled:opacity-60">
          {pending ? "Sending…" : "Send request"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="font-semibold text-[#C9D6F5] underline underline-offset-4">
          Cancel
        </button>
        {state.status === "error" && <p role="alert" className="text-sm font-semibold text-[#FCA5A5]">{state.message}</p>}
      </div>
    </form>
  );
}
