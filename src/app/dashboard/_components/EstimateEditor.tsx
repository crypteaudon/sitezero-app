"use client";

import { useActionState } from "react";
import { saveEstimates, type ActionState } from "../actions";
import { btn } from "./ui";

const field = "min-h-11 w-full rounded-xl border-2 border-line bg-white px-3 text-base focus:border-electric focus:outline-none";

/** One row per service: the low and high price most jobs fall between, plus an optional note. */
export function EstimateEditor({ services, current }: { services: string[]; current: { service: string; low: number; high: number; note?: string }[] }) {
  const [state, run, pending] = useActionState<ActionState, FormData>(saveEstimates, { status: "idle" });
  return (
    <form action={run} className="mt-5 grid gap-4">
      {services.map((s) => {
        const c = current.find((x) => x.service === s);
        return (
          <fieldset key={s} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-[1.2fr_1fr_1fr_1.6fr] sm:items-end">
            <legend className="sr-only">{s}</legend>
            <input type="hidden" name="service" value={s} />
            <p className="font-bold sm:pb-2.5">{s}</p>
            <label className="grid gap-1 text-sm font-semibold">
              From ($)
              <input name="low" inputMode="numeric" defaultValue={c?.low ?? ""} placeholder="e.g. 250" className={field} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              To ($)
              <input name="high" inputMode="numeric" defaultValue={c?.high ?? ""} placeholder="e.g. 900" className={field} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Note (optional)
              <input name="note" maxLength={120} defaultValue={c?.note ?? ""} placeholder="e.g. per room, materials extra" className={field} />
            </label>
          </fieldset>
        );
      })}
      <p className="text-sm text-muted">Leave a service blank to hide it. Visitors see these as &ldquo;Most jobs: $250 to $900&rdquo;, with a note that the final price comes after a free look.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className={btn.primary}>{pending ? "Saving…" : "Save prices"}</button>
        {state.message && <p role={state.status === "error" ? "alert" : "status"} className={`text-sm font-semibold ${state.status === "error" ? "text-warning" : "text-success"}`}>{state.message}</p>}
      </div>
    </form>
  );
}
