"use client";

import { useActionState } from "react";
import { requestScreener, requestWinterPause, type ActionState } from "../actions";
import { btn } from "./ui";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy focus:border-electric focus:outline-none";

const HOURS = ["Nights and weekends", "Nights only (6 pm–8 am)", "Weekends only", "Whenever I don't answer"];

export function ScreenerForm({ requested }: { requested?: { hours: string; status: string } }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestScreener, { status: "idle" });
  if (state.status === "saved" || requested) {
    return (
      <p role="status" className="font-semibold text-success">
        {state.message ?? (requested?.status === "active" ? `On: ${requested.hours.toLowerCase()}.` : `Requested (${requested?.hours.toLowerCase()}). We'll confirm before your first charge.`)}
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="screener-hours" className="font-bold">When should it answer?</label>
      <select id="screener-hours" name="hours" defaultValue={HOURS[0]} className={`${field} max-w-sm`}>
        {HOURS.map((h) => (
          <option key={h}>{h}</option>
        ))}
      </select>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={btn.primary}>
          {pending ? "Sending…" : "Add the call screener"}
        </button>
        {state.status === "error" && <p role="alert" className="text-sm font-semibold text-danger">{state.message}</p>}
      </div>
    </form>
  );
}

/** Next 6 months as "2027-01" values with readable labels. */
function months() {
  const out: { value: string; label: string }[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = 1; i <= 6; i++) {
    const m = new Date(d.getFullYear(), d.getMonth() + i, 1);
    out.push({ value: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`, label: m.toLocaleDateString("en-US", { month: "long", year: "numeric" }) });
  }
  return out;
}

export function WinterPauseForm({ maxMonths, requested }: { maxMonths: number; requested?: { start: string; months: number; status: string } }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestWinterPause, { status: "idle" });
  if (state.status === "saved" || requested) {
    return (
      <p role="status" className="font-semibold text-success">
        {state.message ?? `Pause ${requested?.status === "active" ? "set" : "requested"}: ${requested?.months} ${requested?.months === 1 ? "month" : "months"} from ${requested?.start}.`}
      </p>
    );
  }
  const opts = months();
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid max-w-md gap-3 sm:grid-cols-2">
        <label className="font-bold">
          Starting
          <select name="start" defaultValue={opts[0].value} className={`${field} mt-1.5`}>
            {opts.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="font-bold">
          For
          <select name="months" defaultValue="3" className={`${field} mt-1.5`}>
            {Array.from({ length: maxMonths }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n} {n === 1 ? "month" : "months"}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={btn.secondary}>
          {pending ? "Sending…" : "Request a winter pause"}
        </button>
        {state.status === "error" && <p role="alert" className="text-sm font-semibold text-danger">{state.message}</p>}
      </div>
    </form>
  );
}
