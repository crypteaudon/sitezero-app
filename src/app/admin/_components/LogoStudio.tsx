"use client";

import { useEffect, useState, useTransition } from "react";
import { ICONS, type IconId } from "@/lib/logo/icons";
import type { LogoConfig } from "@/lib/logo/types";
import { studioDeliver, studioPreview } from "../actions";

/** Every logo setting by hand, with a live preview, for a designer finishing a logo. */
export function LogoStudio({ slug, start }: { slug: string; start: LogoConfig }) {
  const [c, setC] = useState<LogoConfig>(start);
  const [svg, setSvg] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, run] = useTransition();
  const set = (p: Partial<LogoConfig>) => setC((x) => ({ ...x, ...p }));
  useEffect(() => {
    const t = setTimeout(() => studioPreview(c).then((r) => setSvg(r.svg ?? "")), 200);
    return () => clearTimeout(t);
  }, [c]);
  const sel = "min-h-10 rounded-lg border-2 border-line px-2";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="grid gap-3">
        <label className="grid gap-1 font-semibold">Name<input className={sel} value={c.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label className="grid gap-1 font-semibold">Second line<input className={sel} value={c.sub ?? ""} onChange={(e) => set({ sub: e.target.value || undefined })} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 font-semibold">Type<select className={sel} value={c.type} onChange={(e) => set({ type: e.target.value as LogoConfig["type"] })}>{["combination", "lettermark", "wordmark", "emblem", "boxed"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="grid gap-1 font-semibold">Style<select className={sel} value={c.style} onChange={(e) => set({ style: e.target.value as LogoConfig["style"] })}>{["modern", "classic", "rugged", "friendly", "bold", "tech", "luxury", "script", "eco"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="grid gap-1 font-semibold">Typeface<select className={sel} value={c.face} onChange={(e) => set({ face: Number(e.target.value) })}>{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n === 0 ? "Main" : `Alternate ${n}`}</option>)}</select></label>
          <label className="grid gap-1 font-semibold">Shape<select className={sel} value={c.shape} onChange={(e) => set({ shape: e.target.value as LogoConfig["shape"] })}>{["rounded", "circle", "hex", "shield"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="grid gap-1 font-semibold">Layout<select className={sel} value={c.layout} onChange={(e) => set({ layout: e.target.value as LogoConfig["layout"] })}><option>inline</option><option>right</option><option>stacked</option></select></label>
          <label className="grid gap-1 font-semibold">Letter case<select className={sel} value={c.case ?? (c.upper ? "upper" : "title")} onChange={(e) => set({ case: e.target.value as LogoConfig["case"], upper: e.target.value === "upper" })}><option>title</option><option>upper</option><option>lower</option></select></label>
          <label className="grid gap-1 font-semibold">Flourish<select className={sel} value={c.flourish ?? "none"} onChange={(e) => set({ flourish: e.target.value as LogoConfig["flourish"] })}>{["none", "bar", "swoosh", "roofline", "peaks"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={!!c.ring} onChange={(e) => set({ ring: e.target.checked })} />Round seal (badges)</label>
        </div>
        <div className="flex flex-wrap gap-4">
          {(["primary", "accent", "ink"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2 font-semibold capitalize">{k}<input type="color" value={c[k]} onChange={(e) => set({ [k]: e.target.value.toUpperCase() })} /></label>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(ICONS) as IconId[]).map((id) => (
            <button key={id} type="button" title={id} onClick={() => set({ icon: id })} className={`flex h-11 w-11 items-center justify-center rounded-lg border-2 ${c.icon === id ? "border-electric" : "border-line"}`}>
              <svg viewBox="0 0 24 24" width="24" height="24"><path d={ICONS[id]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-line bg-white p-6" dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg style="max-width:100%;height:auto;max-height:240px" ') }} />
        <button
          type="button"
          disabled={pending}
          onClick={() => run(async () => { const r = await studioDeliver(slug, c); setMsg(r.message); })}
          className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-electric px-6 font-bold text-white disabled:opacity-60"
        >
          {pending ? "Delivering…" : "Deliver this logo"}
        </button>
        {msg && <p role="status" className="mt-2 font-semibold">{msg}</p>}
      </div>
    </div>
  );
}
