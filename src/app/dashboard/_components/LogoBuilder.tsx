"use client";

import { useState, useTransition } from "react";
import { EmbeddedPay } from "@/app/claim/[slug]/EmbeddedPay";
import { ICONS, type IconId } from "@/lib/logo/icons";
import { PALETTES } from "@/lib/logo/options";
import type { BuilderInput, LogoConfig, LogoStyle, LogoType } from "@/lib/logo/types";
import { askLogoDesigner, makeLogoOptions, pickLogo } from "../actions";
import { btn } from "./ui";

type Option = { config: LogoConfig; svg: string };
type Product = "logo" | "brand_kit";

const TYPE_INFO: { id: LogoType; name: string; text: string }[] = [
  { id: "combination", name: "Icon and name", text: "A picture of your trade beside your name. The most common choice." },
  { id: "lettermark", name: "Initials and name", text: "Your initials in a shape, with your name. Works well small." },
  { id: "wordmark", name: "Name only", text: "Your name in a strong font. Clean and simple." },
  { id: "emblem", name: "Badge", text: "Everything inside a shape, like a patch. Great on trucks and shirts." },
];
const STYLE_INFO: { id: LogoStyle; name: string; text: string }[] = [
  { id: "modern", name: "Modern", text: "Bold and clean" },
  { id: "classic", name: "Classic", text: "Traditional, trusted" },
  { id: "rugged", name: "Rugged", text: "Strong and tough" },
  { id: "friendly", name: "Friendly", text: "Rounded and warm" },
];

const fit = (svg: string, h = 90) => svg.replace("<svg ", `<svg style="max-width:100%;height:auto;max-height:${h}px" `);

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-[20px] border border-line bg-white p-6 md:p-8">
      <legend className="sr-only">{title}</legend>
      <div className="flex items-baseline gap-3">
        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">{n}</span>
        <div>
          <h2 className="text-xl font-extrabold">{title}</h2>
          {hint && <p className="text-muted">{hint}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </fieldset>
  );
}

const choice = (on: boolean) =>
  `flex flex-col gap-2 rounded-2xl border-2 p-4 text-left transition-colors ${on ? "border-electric bg-electric/5" : "border-line hover:border-navy"}`;

export function LogoBuilder(props: {
  defaults: BuilderInput;
  siteColors: { primary: string; accent: string; ink: string };
  icons: IconId[];
  typeExamples: Record<LogoType, string>;
  styleExamples: Record<LogoStyle, string>;
  rounds: number;
  options: Option[];
  live: boolean;
  prices: { logo: number; brandKit: number; upgrade: boolean };
}) {
  const [input, setInput] = useState<BuilderInput>(props.defaults);
  const [rounds, setRounds] = useState(props.rounds);
  const [options, setOptions] = useState<Option[]>(props.options);
  const [picked, setPicked] = useState<number | null>(null);
  const [secret, setSecret] = useState<{ s: string; summary: string } | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<BuilderInput>) => setInput((i) => ({ ...i, ...patch }));
  const paletteId = PALETTES.find((p) => p.primary === input.palette.primary && p.accent === input.palette.accent)?.id ?? (input.palette.primary === props.siteColors.primary && input.palette.accent === props.siteColors.accent ? "site" : "custom");

  const generate = () =>
    start(async () => {
      setError(null);
      setPicked(null);
      const r = await makeLogoOptions(input);
      if (r.error) return setError(r.error);
      setRounds(r.rounds ?? rounds);
      setOptions(r.options ?? []);
      requestAnimationFrame(() => document.getElementById("your-logos")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    });

  const pay = (product: Product, manual: boolean) =>
    start(async () => {
      setError(null);
      const r = manual ? await askLogoDesigner(notes, product) : await pickLogo(picked ?? -1, product);
      if (r.error || !r.clientSecret) return setError(r.error ?? "Something went wrong.");
      const price = product === "logo" ? props.prices.logo : props.prices.brandKit;
      setSecret({ s: r.clientSecret, summary: `${product === "logo" ? "Logo" : "Logo + brand kit"}${manual ? " with a designer" : ""}, $${price} one time` });
    });

  if (secret) return <EmbeddedPay clientSecret={secret.s} summary={secret.summary} onBack={() => setSecret(null)} backLabel="Back to my logos" />;

  const productChoice = (manual: boolean) => (
    <div className="grid gap-3 sm:grid-cols-2">
      <button type="button" disabled={pending} onClick={() => pay("logo", manual)} className={choice(false)}>
        <span className="flex items-baseline justify-between gap-2"><strong className="text-lg">Logo</strong><strong className="text-lg">${props.prices.logo}</strong></span>
        <span className="text-sm text-muted">Every logo file (SVG and PNG, light, dark, icon, one color), added to your website.</span>
      </button>
      <button type="button" disabled={pending} onClick={() => pay("brand_kit", manual)} className={choice(true)}>
        <span className="flex items-baseline justify-between gap-2"><strong className="text-lg">Logo + brand kit</strong><strong className="text-lg">${props.prices.brandKit}</strong></span>
        <span className="text-sm text-muted">The same logo files, plus colors, fonts, business cards, social images, letterhead, email signature and your brand voice.</span>
        <a href="/brand-kit-sample" target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()} className="text-sm font-semibold text-electric underline underline-offset-4">See a sample brand kit</a>
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <Step n={1} title="Your name on the logo" hint="Shorter names make stronger logos. Leave out LLC or Inc.">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 font-semibold">Business name
            <input value={input.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3 font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 font-semibold">Second line <span className="font-normal text-muted">(optional, like &ldquo;Painting Co.&rdquo;)</span>
            <input value={input.sub ?? ""} maxLength={32} onChange={(e) => set({ sub: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3 font-normal" />
          </label>
        </div>
      </Step>

      <Step n={2} title="Logo types you like" hint="Pick any. Pick none and we'll show you a mix.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TYPE_INFO.map((t) => {
            const on = input.types.includes(t.id);
            return (
              <button key={t.id} type="button" aria-pressed={on} onClick={() => set({ types: on ? input.types.filter((x) => x !== t.id) : [...input.types, t.id] })} className={choice(on)}>
                <span className="flex h-28 items-center justify-center rounded-xl bg-white" dangerouslySetInnerHTML={{ __html: fit(props.typeExamples[t.id]) }} />
                <strong>{t.name}</strong>
                <span className="text-sm text-muted">{t.text}</span>
              </button>
            );
          })}
        </div>
      </Step>

      <Step n={3} title="Style" hint="The feel of the lettering.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STYLE_INFO.map((s) => (
            <button key={s.id} type="button" aria-pressed={input.style === s.id} onClick={() => set({ style: s.id })} className={choice(input.style === s.id)}>
              <span className="flex h-24 items-center justify-center rounded-xl bg-white" dangerouslySetInnerHTML={{ __html: fit(props.styleExamples[s.id], 70) }} />
              <strong>{s.name}</strong>
              <span className="text-sm text-muted">{s.text}</span>
            </button>
          ))}
        </div>
      </Step>

      <Step n={4} title="Colors" hint="Your main color, plus an accent for small touches.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <button type="button" aria-pressed={paletteId === "site"} onClick={() => set({ palette: props.siteColors })} className={choice(paletteId === "site")}>
            <span className="flex h-10 overflow-hidden rounded-lg"><span className="flex-[2]" style={{ background: props.siteColors.primary }} /><span className="flex-1" style={{ background: props.siteColors.accent }} /></span>
            <strong className="text-sm">My website colors</strong>
          </button>
          {PALETTES.map((p) => (
            <button key={p.id} type="button" aria-pressed={paletteId === p.id} onClick={() => set({ palette: { primary: p.primary, accent: p.accent, ink: p.ink } })} className={choice(paletteId === p.id)}>
              <span className="flex h-10 overflow-hidden rounded-lg"><span className="flex-[2]" style={{ background: p.primary }} /><span className="flex-1" style={{ background: p.accent }} /></span>
              <strong className="text-sm">{p.name}</strong>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <span className="font-semibold">Or choose your own:</span>
          <label className="flex items-center gap-2">Main
            <input type="color" value={input.palette.primary} onChange={(e) => set({ palette: { ...input.palette, primary: e.target.value.toUpperCase() } })} className="h-10 w-14 cursor-pointer rounded border border-line" />
          </label>
          <label className="flex items-center gap-2">Accent
            <input type="color" value={input.palette.accent} onChange={(e) => set({ palette: { ...input.palette, accent: e.target.value.toUpperCase() } })} className="h-10 w-14 cursor-pointer rounded border border-line" />
          </label>
        </div>
      </Step>

      <Step n={5} title="Icon" hint="Optional. Pick one, or let us choose for your trade.">
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!input.icon} onClick={() => set({ icon: undefined })} className={`${choice(!input.icon)} min-h-16 justify-center px-4`}>
            <strong className="text-sm">Choose for me</strong>
          </button>
          {props.icons.map((id) => (
            <button key={id} type="button" aria-pressed={input.icon === id} aria-label={`${id} icon`} onClick={() => set({ icon: id })} className={`${choice(input.icon === id)} h-16 w-16 items-center justify-center p-0`}>
              <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d={ICONS[id]} fill="none" stroke={input.palette.primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ))}
        </div>
      </Step>

      <Step n={6} title="For your business cards" hint="Optional. Goes on business cards and your email signature in the brand kit.">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 font-semibold">Your name
            <input value={input.contactName ?? ""} maxLength={40} onChange={(e) => set({ contactName: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3 font-normal" autoComplete="name" />
          </label>
          <label className="flex flex-col gap-1.5 font-semibold">Title
            <input value={input.contactTitle ?? ""} maxLength={30} placeholder="Owner" onChange={(e) => set({ contactTitle: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3 font-normal" />
          </label>
        </div>
      </Step>

      {rounds === 0 && (
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={generate} disabled={pending} className={btn.primary}>{pending ? "Designing…" : "Show my logos"}</button>
          <span className="text-muted">Free to try. You only pay when you pick one.</span>
        </div>
      )}
      {error && <p role="alert" className="font-semibold text-warning">{error}</p>}

      {options.length > 0 && (
        <section id="your-logos" aria-labelledby="your-logos-h" className="scroll-mt-24 rounded-[20px] border border-line bg-white p-6 md:p-8">
          <h2 id="your-logos-h" className="text-2xl font-extrabold">Your logos{rounds === 2 ? ", round 2" : ""}</h2>
          <p className="text-muted">Pick the one you like. You get every file, and it goes on your website right away.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {options.map((o, i) => (
              <button key={i} type="button" aria-pressed={picked === i} onClick={() => setPicked(i)} className={`${choice(picked === i)} items-stretch`}>
                <span className="flex h-44 items-center justify-center rounded-xl bg-white p-3" dangerouslySetInnerHTML={{ __html: fit(o.svg, 140) }} />
                <span className="font-bold">{picked === i ? "Selected" : `Option ${i + 1}`}</span>
              </button>
            ))}
          </div>

          {picked !== null && (
            <div className="mt-6 rounded-2xl bg-[#F4F6FA] p-5">
              <h3 className="text-lg font-bold">Finish your logo</h3>
              {props.live ? (
                <div className="mt-3">{productChoice(false)}</div>
              ) : (
                <p className="mt-2 text-muted">Put your website live first (Plan &amp; billing), then come back to finish your logo. Your options are saved.</p>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-line pt-5">
            {rounds < 2 ? (
              <div className="flex flex-wrap items-center gap-4">
                <button type="button" onClick={generate} disabled={pending} className={btn.secondary}>{pending ? "Designing…" : "None of these? Show me 6 new ones"}</button>
                <span className="text-sm text-muted">Change your answers above first if you like. You get one more round.</span>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-bold">Still not right? Ask our designer</h3>
                <p className="text-muted">A SiteZero designer emails you within one business day, talks through what you want, and sends new options until you&apos;re happy. Same price.</p>
                <label className="mt-3 flex flex-col gap-1.5 font-semibold">What would you change?
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1500} rows={3} placeholder="For example: I liked option 2 but want a truck instead of a house, and a darker green." className="rounded-xl border-2 border-line p-3 font-normal" />
                </label>
                <div className="mt-3">{props.live ? productChoice(true) : <p className="text-muted">Put your website live first, then ask our designer.</p>}</div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
