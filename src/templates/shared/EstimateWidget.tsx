"use client";

import { useState } from "react";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

/** Instant price estimate (add-on): pick a service, see the range the owner set for most jobs. */
export function EstimateWidget({ items, onDark = true }: { items: { service: string; low: number; high: number; note?: string }[]; onDark?: boolean }) {
  const [i, setI] = useState(0);
  if (!items.length) return null;
  const it = items[Math.min(i, items.length - 1)]!;
  return (
    <div className={`mt-10 rounded-[var(--radius)] p-6 ${onDark ? "bg-white/10 ring-1 ring-white/15" : "bg-[var(--c-surface)]"}`}>
      <p className="text-lg font-bold">What most jobs cost</p>
      <label className="mt-3 grid gap-1.5 text-sm font-semibold">
        Pick a service
        <select value={i} onChange={(e) => setI(Number(e.target.value))} className="min-h-12 rounded-[calc(var(--radius)*.6)] bg-white px-3 text-base font-normal text-[#111]">
          {items.map((x, k) => (
            <option key={x.service} value={k}>{x.service}</option>
          ))}
        </select>
      </label>
      <p className="mt-4 display text-3xl text-[var(--c-accent-ink)]" aria-live="polite">
        {money(it.low)} to {money(it.high)}
      </p>
      {it.note && <p className="mt-1 opacity-80">{it.note}</p>}
      <p className="mt-2 text-sm opacity-70">Most jobs fall in this range. Your exact price comes after a free look.</p>
    </div>
  );
}
