"use client";

import { useState, useTransition } from "react";
import { contrast, normalizeHex, textOn } from "@/lib/color";
import { saveBrand, type ActionState } from "../actions";
import { btn } from "./ui";

const PRESETS = ["#1D4ED8", "#0F766E", "#15803D", "#B91C1C", "#EA580C", "#CA8A04", "#7C3AED", "#0B1B3F", "#111827"];

function ColorField({ id, label, help, value, onChange }: { id: string; label: string; help: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setDraft(value);
  }
  return (
    <div>
      <label htmlFor={id} className="block font-bold">{label}</label>
      <p className="text-sm text-muted">{help}</p>
      <div className="mt-3 flex items-center gap-3">
        <input type="color" aria-label={`${label} picker`} value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-11 w-14 cursor-pointer rounded-lg border-2 border-line bg-white p-1" />
        <input
          id={id}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex) onChange(hex);
          }}
          spellCheck={false}
          autoCapitalize="characters"
          maxLength={7}
          className="w-32 rounded-xl border-2 border-line bg-white px-3 py-2.5 font-mono text-base uppercase focus:border-electric focus:outline-none"
        />
      </div>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${label} suggestions`}>
        {PRESETS.map((p) => (
          <li key={p}>
            <button type="button" onClick={() => onChange(p)} aria-label={`Use ${p}`} aria-pressed={p === value} className={`h-8 w-8 rounded-full border-2 ${p === value ? "border-navy ring-2 ring-electric ring-offset-2" : "border-white shadow-[0_0_0_1px_#d5def2]"}`} style={{ background: p }} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Owner brand colors: a main color for buttons and an accent for small highlights. */
export function BrandColors({ initial, designPrimary, designAccent }: { initial?: { primary: string; accent?: string }; designPrimary: string; designAccent: string }) {
  const [primary, setPrimary] = useState(initial?.primary ?? designPrimary);
  const [accent, setAccent] = useState(initial?.accent ?? designAccent);
  const [custom, setCustom] = useState(Boolean(initial));
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [pending, start] = useTransition();
  const onText = textOn(primary);
  const lowOnWhite = contrast(primary, "#FFFFFF") < 3;

  const save = (colors: { primary: string; accent?: string } | null) =>
    start(async () => {
      const r = await saveBrand(colors);
      setState(r);
      if (r.status === "saved") {
        setCustom(Boolean(colors));
        if (!colors) {
          setPrimary(designPrimary);
          setAccent(designAccent);
        }
      }
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-6">
        <ColorField id="brand-primary" label="Main color" help="Buttons and the call bar." value={primary} onChange={setPrimary} />
        <ColorField id="brand-accent" label="Accent color" help="Icons, numbers and small highlights." value={accent} onChange={setAccent} />
      </div>

      <div className="flex flex-col gap-3">
        <p className="font-bold">Preview</p>
        <div className="rounded-2xl border border-line bg-white p-5" aria-hidden="true">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />
            Serving your area
          </p>
          <p className="mt-2 text-xl font-extrabold">Your headline here</p>
          <span className="mt-4 inline-flex min-h-11 items-center rounded-xl px-5 font-bold" style={{ background: primary, color: onText }}>
            Call now
          </span>
        </div>
        {lowOnWhite && <p className="text-sm text-warning">This color is light. We&apos;ll darken it a little where it&apos;s used for text so it stays easy to read.</p>}
      </div>

      <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
        <button type="button" disabled={pending} onClick={() => save({ primary, accent })} className={btn.primary}>
          {pending ? "Saving…" : "Save colors"}
        </button>
        {custom && (
          <button type="button" disabled={pending} onClick={() => save(null)} className={btn.secondary}>
            Use design colors
          </button>
        )}
        <p role="status" aria-live="polite" className={`text-sm ${state.status === "error" ? "font-semibold text-danger" : "text-muted"}`}>
          {state.message}
        </p>
      </div>
    </div>
  );
}
