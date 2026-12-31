"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EmbeddedPay } from "@/app/claim/[slug]/EmbeddedPay";
import { PALETTES } from "@/lib/logo/options";
import { USES, VIBES } from "@/lib/logo/vibes";
import type { BuilderInput, LogoBrief, LogoConfig, LogoType } from "@/lib/logo/types";
import { askLogoDesigner, makeLogoOptions, pickLogo, refineLogo, uploadBriefLogo } from "../actions";
import { btn } from "./ui";

type Option = { config: LogoConfig; svg: string; why?: string };
type Product = "logo" | "brand_kit";

const TYPE_INFO: { id: LogoType; name: string; text: string; like: string }[] = [
  { id: "combination", name: "Icon and name", text: "A symbol of what you do beside your name. The most popular for trades.", like: "Lowe's, Amazon, Puma" },
  { id: "emblem", name: "Badge", text: "Everything inside a shield or circle. Great on truck doors and shirt patches.", like: "Harley-Davidson, Starbucks, Warner Bros." },
  { id: "lettermark", name: "Initials", text: "Your initials in a bold mark. Good for long names and hats.", like: "HP, GE, IBM" },
  { id: "wordmark", name: "Name only", text: "Your name in strong lettering. Easy to read from the street.", like: "Coca-Cola, Google, FedEx" },
];

const EMPTY_BRIEF: LogoBrief = { vibes: [], uses: [] };
const PICK_REASONS = ["24/7 emergency service", "Upfront, flat-rate pricing", "Family-owned", "Owner on every job", "Fast scheduling", "Clean job sites", "Eco-friendly"];

/** Small line pictures for the "where it goes" cards. */
const USE_ICONS: Record<string, string> = {
  truck: "M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5v3h-7M6 18.5a1.8 1.8 0 1 0 0-.1M17 18.5a1.8 1.8 0 1 0 0-.1",
  shirts: "M8 3 3.5 6l2 4 2-1V21h9V9l2 1 2-4L16 3c-.5 1.7-2 3-4 3S8.5 4.7 8 3Z",
  signs: "M4 4h16v10H4zM8 14v7M16 14v7M7 8h10M7 11h6",
  web: "M3 5h18v13H3zM3 9h18M6 7h.01M8.5 7h.01M10 18l-1 3h6l-1-3",
  print: "M3.5 6.5h17v11h-17zM6.5 10h6M6.5 13h9M15.5 10h2",
};

/** A card's picture: the brand example logo when there is one, otherwise a sample drawn with their name. */
function Picture({ file, svg }: { file?: string; svg: string }) {
  if (file)
    return (
      <span className="flex h-28 items-center justify-center rounded-xl bg-white p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={file} alt="" className="max-h-full max-w-full object-contain" />
      </span>
    );
  return <span className="flex h-28 items-center justify-center rounded-xl bg-white" dangerouslySetInnerHTML={{ __html: fit(svg, 96) }} />;
}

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
  typeExamples: Record<LogoType, string>;
  vibeExamples: Record<string, string>;
  /** Brand example images per card, from public/brand-examples (supplied by SiteZero). */
  examples: Record<string, string[]>;
  rounds: number;
  options: Option[];
  refined: Option[];
  refinesLeft: number;
  /** Logo we already have for them (uploaded, or found on their old website). */
  currentLogo?: string;
  live: boolean;
  prices: { logo: number; brandKit: number; upgrade: boolean };
  /** Whether the brand kit is offered beside the logo. */
  brandKit: boolean;
  /** Whether owners can hand the logo to a human designer after two rounds. */
  designer: boolean;
}) {
  const router = useRouter();
  const [input, setInput] = useState<BuilderInput>(props.defaults);
  const [rounds, setRounds] = useState(props.rounds);
  const [options, setOptions] = useState<Option[]>(props.options);
  const [picked, setPickedRaw] = useState<number | null>(null);
  const [refined, setRefined] = useState<Option[]>(props.refined);
  const [refPicked, setRefPicked] = useState<number | null>(null);
  const [refinesLeft, setRefinesLeft] = useState(props.refinesLeft);
  const [refineTarget, setRefineTarget] = useState<{ from: "options" | "refined"; i: number } | null>(null);
  const [refineNote, setRefineNote] = useState("");

  const setPicked = (i: number | null) => { setPickedRaw(i); setRefPicked(null); };
  const pickRefined = (i: number) => { setRefPicked(i); setPickedRaw(null); };
  const refine = () =>
    start(async () => {
      if (!refineTarget) return;
      setError(null);
      const r = await refineLogo(refineTarget.i, refineTarget.from, refineNote);
      if (r.error) return setError(r.error);
      setRefined(r.options ?? []);
      setRefinesLeft(r.refinesLeft ?? 0);
      setRefineTarget(null);
      setRefineNote("");
      setRefPicked(null);
      setPickedRaw(null);
      requestAnimationFrame(() => document.getElementById("refined")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    });
  const [secret, setSecret] = useState<{ s: string; summary: string } | null>(null);
  const [notes, setNotes] = useState("");
  const [liked, setLiked] = useState<number[]>([]);
  const [change, setChange] = useState("");
  const brief = input.brief ?? EMPTY_BRIEF;
  const setBrief = (patch: Partial<LogoBrief>) => setInput((i) => ({ ...i, brief: { ...(i.brief ?? EMPTY_BRIEF), ...patch } }));
  const [uploading, setUploading] = useState(false);
  const logoUrl = brief.existing?.url ?? props.currentLogo;
  const logoUse = brief.existing?.use ?? (props.currentLogo ? "refresh" : undefined);
  const setLogoUse = (use: "refresh" | "keep" | "fresh", url = logoUrl) => url && setBrief({ existing: { url, use } });
  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.set("logo", file);
    const r = await uploadBriefLogo(fd);
    setUploading(false);
    if (r.error || !r.url) return setError(r.error ?? "The logo didn't upload.");
    setLogoUse("refresh", r.url);
  };
  const comps = [...(brief.competitors ?? []), "", "", ""].slice(0, 3);
  const setComp = (i: number, v: string) => {
    const next = [...comps];
    next[i] = v;
    setBrief({ competitors: next });
  };
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<BuilderInput>) => setInput((i) => ({ ...i, ...patch }));
  const paletteId = PALETTES.find((p) => p.primary === input.palette.primary && p.accent === input.palette.accent)?.id ?? (input.palette.primary === props.siteColors.primary && input.palette.accent === props.siteColors.accent ? "site" : "custom");

  const generate = () =>
    start(async () => {
      setError(null);
      setPicked(null);
      const withLogo = !input.brief?.existing && props.currentLogo ? { ...input, brief: { ...(input.brief ?? EMPTY_BRIEF), existing: { url: props.currentLogo, use: "refresh" as const } } } : input;
      const clean = { ...withLogo, brief: withLogo.brief ? { ...withLogo.brief, competitors: (withLogo.brief.competitors ?? []).map((c) => c.trim()).filter(Boolean) } : undefined };
      const r = await makeLogoOptions(clean, rounds === 1 ? { notes: change, liked } : undefined);
      if (r.error) return setError(r.error);
      setRounds(r.rounds ?? rounds);
      setOptions(r.options ?? []);
      setLiked([]);
      requestAnimationFrame(() => document.getElementById("your-logos")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    });

  const pay = (product: Product, manual: boolean) =>
    start(async () => {
      setError(null);
      const r = manual ? await askLogoDesigner(notes, product) : refPicked !== null ? await pickLogo(refPicked, product, "refined") : await pickLogo(picked ?? -1, product);
      if (r.error) return setError(r.error);
      if ("done" in r && r.done) return router.refresh();
      if (!r.clientSecret) return setError("Something went wrong.");
      const price = product === "logo" ? props.prices.logo : props.prices.brandKit;
      setSecret({ s: r.clientSecret, summary: `${product === "logo" ? "Logo" : "Logo + brand kit"}${manual ? " with a designer" : ""}, $${price} one time` });
    });

  if (secret) return <EmbeddedPay clientSecret={secret.s} summary={secret.summary} onBack={() => setSecret(null)} backLabel="Back to my logos" />;

  const productChoice = (manual: boolean) =>
    !props.brandKit ? (
      <button type="button" disabled={pending} onClick={() => pay("logo", manual)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-electric px-6 text-lg font-bold text-white hover:bg-electric-deep disabled:opacity-60">
        {pending ? "Saving…" : manual ? (props.prices.logo ? `Ask our designer, $${props.prices.logo}` : "Ask our designer, free") : props.prices.logo ? `Get this logo, $${props.prices.logo}` : "Get this logo, free"}
      </button>
    ) : (
    <div className="grid gap-3 sm:grid-cols-2">
      <button type="button" disabled={pending} onClick={() => pay("logo", manual)} className={choice(false)}>
        <span className="flex items-baseline justify-between gap-2"><strong className="text-lg">Logo</strong><strong className="text-lg">{props.prices.logo ? `$${props.prices.logo}` : "Free"}</strong></span>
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
      <Step n={1} title="The basics" hint="About a minute. Only your name is required.">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Business name</span>
            <input value={input.name} maxLength={40} onChange={(e) => set({ name: e.target.value, sub: undefined })} className="min-h-11 rounded-xl border-2 border-line px-3" />
            <span className="text-sm text-muted">Exact spelling. We put words like &ldquo;Painting Co.&rdquo; on their own line for you.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Tagline <span className="font-normal text-muted">(optional)</span></span>
            <input value={brief.tagline ?? ""} maxLength={60} placeholder="For example: Done right, the first time" onChange={(e) => setBrief({ tagline: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3" />
            <span className="text-sm text-muted">{props.brandKit ? "Used in your brand kit, and under short logos when it fits." : "Used under short logos and on badges when it fits."}</span>
          </label>
        </div>
        <label className="mt-4 flex flex-col gap-1.5">
          <span className="font-semibold">What makes homeowners pick you over the other guys?</span>
          <textarea value={brief.different ?? ""} maxLength={300} rows={2} placeholder="Write it in your own words, or tap the ideas below to add them." onChange={(e) => setBrief({ different: e.target.value })} className="rounded-xl border-2 border-line p-3" />
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {PICK_REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setBrief({ different: [brief.different, r].filter(Boolean).join(", ").slice(0, 300) })} className="rounded-full border border-line px-3 py-1 text-sm hover:border-navy">+ {r}</button>
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="font-semibold">Your current logo <span className="font-normal text-muted">(optional)</span></span>
            {logoUrl ? (
              <div className="flex flex-col gap-3 rounded-2xl border-2 border-line p-4">
                <span className="flex h-24 items-center justify-center rounded-xl bg-[#F4F6FA] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt="Your current logo" className="max-h-full max-w-full object-contain" />
                </span>
                <div className="flex flex-wrap gap-2">
                  {([["refresh", "Refresh it"], ["keep", "Keep its colors"], ["fresh", "Start fresh"]] as const).map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={logoUse === id} onClick={() => setLogoUse(id)} className={`min-h-10 rounded-full border-2 px-4 text-sm font-semibold ${logoUse === id ? "border-electric bg-electric text-white" : "border-line hover:border-navy"}`}>{label}</button>
                  ))}
                </div>
                <label className="text-sm font-semibold text-electric underline underline-offset-4">
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
                  {uploading ? "Uploading…" : "Use a different picture"}
                </label>
              </div>
            ) : (
              <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line p-4 text-center hover:border-navy">
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
                <strong>{uploading ? "Uploading…" : "Upload your current logo"}</strong>
                <span className="text-sm text-muted">If you have one: we can refresh it, keep its colors, or start fresh.</span>
              </label>
            )}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">The story behind your name <span className="font-normal text-muted">(optional)</span></span>
            <textarea value={brief.story ?? ""} maxLength={400} rows={5} onChange={(e) => setBrief({ story: e.target.value })} placeholder="For example: named after my grandfather, who started mowing lawns on this street in 1978" className="rounded-xl border-2 border-line p-3" />
            <span className="text-sm text-muted">The best logos often come from here.</span>
          </label>
        </div>
      </Step>

      <Step n={2} title="Pick your logo style" hint="Tap 1 or 2.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TYPE_INFO.map((t) => {
            const on = input.types.includes(t.id);
            const full = !on && input.types.length >= 2;
            return (
              <button key={t.id} type="button" aria-pressed={on} disabled={full} onClick={() => set({ types: on ? input.types.filter((x) => x !== t.id) : [...input.types, t.id] })} className={`${choice(on)} disabled:opacity-50`}>
                <Picture file={props.examples[`style-${t.id}`]?.[0]} svg={props.typeExamples[t.id]} />
                <strong>{t.name}</strong>
                <span className="text-sm text-muted">{t.text}</span>
              </button>
            );
          })}
        </div>
      </Step>

      <Step n={3} title="Pick your vibe" hint="Tap up to 2 that fit your crew.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {VIBES.map((v) => {
            const on = brief.vibes.includes(v.id);
            const full = !on && brief.vibes.length >= 2;
            return (
              <button key={v.id} type="button" aria-pressed={on} disabled={full} onClick={() => setBrief({ vibes: on ? brief.vibes.filter((x) => x !== v.id) : [...brief.vibes, v.id] })} className={`${choice(on)} disabled:opacity-50`}>
                <Picture file={props.examples[`vibe-${v.id}`]?.[0]} svg={props.vibeExamples[v.id] ?? ""} />
                <strong>{v.label}</strong>
                <span className="text-sm text-muted">{v.note}</span>
              </button>
            );
          })}
        </div>
      </Step>

      <Step n={4} title="Colors" hint="Pick a set, choose your own, or leave it to us.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <button type="button" aria-pressed={!!brief.designerColors} onClick={() => setBrief({ designerColors: true })} className={choice(!!brief.designerColors)}>
            <span className="flex h-10 overflow-hidden rounded-lg" style={{ background: "conic-gradient(#1E3A8A, #B91C1C, #EAB308, #166534, #0284C7, #1E3A8A)" }} />
            <strong className="text-sm">Designer&apos;s choice</strong>
          </button>
          <button type="button" aria-pressed={!brief.designerColors && paletteId === "site"} onClick={() => { set({ palette: props.siteColors }); setBrief({ designerColors: false }); }} className={choice(!brief.designerColors && paletteId === "site")}>
            <span className="flex h-10 overflow-hidden rounded-lg"><span className="flex-[2]" style={{ background: props.siteColors.primary }} /><span className="flex-1" style={{ background: props.siteColors.accent }} /></span>
            <strong className="text-sm">My website colors</strong>
          </button>
          {PALETTES.map((p) => (
            <button key={p.id} type="button" aria-pressed={!brief.designerColors && paletteId === p.id} onClick={() => { set({ palette: { primary: p.primary, accent: p.accent, ink: p.ink } }); setBrief({ designerColors: false }); }} className={choice(!brief.designerColors && paletteId === p.id)}>
              <span className="flex h-10 overflow-hidden rounded-lg"><span className="flex-[2]" style={{ background: p.primary }} /><span className="flex-1" style={{ background: p.accent }} /></span>
              <strong className="text-sm">{p.name}</strong>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <span className="font-semibold">Or choose your own:</span>
          <label className="flex items-center gap-2">Main
            <input type="color" value={input.palette.primary} onChange={(e) => { set({ palette: { ...input.palette, primary: e.target.value.toUpperCase() } }); setBrief({ designerColors: false }); }} className="h-10 w-14 cursor-pointer rounded border border-line" />
          </label>
          <label className="flex items-center gap-2">Accent
            <input type="color" value={input.palette.accent} onChange={(e) => { set({ palette: { ...input.palette, accent: e.target.value.toUpperCase() } }); setBrief({ designerColors: false }); }} className="h-10 w-14 cursor-pointer rounded border border-line" />
          </label>
        </div>
        <label className="mt-5 flex flex-col gap-1.5">
          <span className="font-semibold">Hard no&apos;s <span className="font-normal text-muted">(colors, symbols or looks to avoid)</span></span>
          <input value={brief.avoid ?? ""} maxLength={300} placeholder="For example: no cartoon mascots, no wrenches, no red" onChange={(e) => setBrief({ avoid: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3" />
        </label>
      </Step>

      <Step n={5} title="Where will it go?" hint="Tap all that apply. We design for the toughest one.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {USES.map((u) => {
            const on = brief.uses.includes(u.id);
            return (
              <button key={u.id} type="button" aria-pressed={on} onClick={() => setBrief({ uses: on ? brief.uses.filter((x) => x !== u.id) : [...brief.uses, u.id] })} className={choice(on)}>
                <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d={USE_ICONS[u.id]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <strong className="text-sm">{u.label}</strong>
                <span className="text-xs text-muted">{u.note}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Your name for business cards <span className="font-normal text-muted">(optional)</span></span>
            <input value={input.contactName ?? ""} maxLength={40} onChange={(e) => set({ contactName: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3" autoComplete="name" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Your title <span className="font-normal text-muted">(optional)</span></span>
            <input value={input.contactTitle ?? ""} maxLength={30} placeholder="Owner" onChange={(e) => set({ contactTitle: e.target.value })} className="min-h-11 rounded-xl border-2 border-line px-3" />
          </label>
        </div>
      </Step>

      <Step n={6} title="Competitors" hint="Optional. Links to up to 3 local competitors (website, Facebook page or logo picture), so your logo stands apart.">
        <div className="grid gap-3 sm:grid-cols-3">
          {comps.map((c, i) => (
            <label key={i} className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Competitor {i + 1}</span>
              <input type="url" inputMode="url" value={c} maxLength={300} placeholder="https://" onChange={(e) => setComp(i, e.target.value)} className="min-h-11 rounded-xl border-2 border-line px-3" />
            </label>
          ))}
        </div>
      </Step>

      {rounds === 0 && (
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={generate} disabled={pending} className={btn.primary}>{pending ? "Sketching 8 concepts, keeping the best 6…" : "Show my logos"}</button>
          <span className="text-muted">{pending ? "This takes a minute or two." : "Free to try. You only pay when you pick one."}</span>
        </div>
      )}
      {error && <p role="alert" className="font-semibold text-warning">{error}</p>}

      {options.length > 0 && (
        <section id="your-logos" aria-labelledby="your-logos-h" className="scroll-mt-24 rounded-[20px] border border-line bg-white p-6 md:p-8">
          <h2 id="your-logos-h" className="text-2xl font-extrabold">Your logos{rounds === 2 ? ", round 2" : ""}</h2>
          <p className="text-muted">Made from your brief. Pick the one you like; you get every file, and it goes on your website right away.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {options.map((o, i) => (
              <div key={i} className={`${choice(picked === i)} items-stretch`}>
                <button type="button" aria-pressed={picked === i} onClick={() => setPicked(i)} className="flex h-44 items-center justify-center rounded-xl bg-white p-3" aria-label={`Choose option ${i + 1}`} dangerouslySetInnerHTML={{ __html: fit(o.svg, 140) }} />
                {o.why && <p className="text-sm text-muted">{o.why}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button type="button" onClick={() => setPicked(i)} className="font-bold text-electric underline underline-offset-4">{picked === i ? "Selected" : "Choose this one"}</button>
                  {refinesLeft > 0 && (
                    <button type="button" onClick={() => setRefineTarget({ from: "options", i })} className="rounded-full border-2 border-line px-3 py-1 text-sm font-semibold hover:border-navy">Refine</button>
                  )}
                  {rounds === 1 && (
                    <button type="button" aria-pressed={liked.includes(i)} onClick={() => setLiked((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]))} className={`rounded-full border-2 px-3 py-1 text-sm font-semibold ${liked.includes(i) ? "border-success text-success" : "border-line"}`}>
                      {liked.includes(i) ? "♥ Liked" : "♡ Like"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {refineTarget && (
            <div className="mt-6 rounded-2xl border-2 border-electric bg-electric/5 p-5">
              <h3 className="text-lg font-bold">Refine {refineTarget.from === "refined" ? `refined version ${refineTarget.i + 1}` : `option ${refineTarget.i + 1}`}</h3>
              <p className="text-muted">We keep the idea and polish the craft: cleaner symbol, better balance, sharper color. You get 3 refined versions. {refinesLeft} refinement{refinesLeft === 1 ? "" : "s"} left.</p>
              <label className="mt-3 flex flex-col gap-1.5">
                <span className="font-semibold">Anything to change? <span className="font-normal text-muted">(optional)</span></span>
                <input value={refineNote} onChange={(e) => setRefineNote(e.target.value)} maxLength={500} placeholder="For example: make the leaf bigger and the green darker" className="min-h-11 rounded-xl border-2 border-line px-3" />
              </label>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button type="button" onClick={refine} disabled={pending} className={btn.primary}>{pending ? "Refining… about a minute" : "Refine it"}</button>
                <button type="button" onClick={() => setRefineTarget(null)} className="font-semibold text-muted underline underline-offset-4">Cancel</button>
              </div>
            </div>
          )}

          {refined.length > 0 && (
            <div id="refined" className="mt-6 scroll-mt-24 border-t border-line pt-5">
              <h3 className="text-xl font-extrabold">Refined versions</h3>
              <p className="text-muted">Same idea, polished. Pick one, or refine again{refinesLeft > 0 ? ` (${refinesLeft} left)` : ""}.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {refined.map((o, i) => (
                  <div key={i} className={`${choice(refPicked === i)} items-stretch`}>
                    <button type="button" aria-pressed={refPicked === i} onClick={() => pickRefined(i)} className="flex h-44 items-center justify-center rounded-xl bg-white p-3" aria-label={`Choose refined version ${i + 1}`} dangerouslySetInnerHTML={{ __html: fit(o.svg, 140) }} />
                    {o.why && <p className="text-sm text-muted">{o.why}</p>}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button type="button" onClick={() => pickRefined(i)} className="font-bold text-electric underline underline-offset-4">{refPicked === i ? "Selected" : "Choose this one"}</button>
                      {refinesLeft > 0 && (
                        <button type="button" onClick={() => setRefineTarget({ from: "refined", i })} className="rounded-full border-2 border-line px-3 py-1 text-sm font-semibold hover:border-navy">Refine again</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(picked !== null || refPicked !== null) && (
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
              <div>
                <h3 className="text-lg font-bold">None of these? Get 6 new ones</h3>
                <p className="text-muted">Tap ♡ on any you partly like, and tell us what to change. You can also edit your brief above. You get one more round.</p>
                <label className="mt-3 flex flex-col gap-1.5 font-semibold">What would you change?
                  <textarea value={change} onChange={(e) => setChange(e.target.value)} maxLength={800} rows={2} placeholder="For example: more modern, a darker blue, and a truck instead of a house" className="rounded-xl border-2 border-line p-3 font-normal" />
                </label>
                <button type="button" onClick={generate} disabled={pending} className={`${btn.secondary} mt-3`}>{pending ? "Designing…" : "Show me 6 new ones"}</button>
              </div>
            ) : props.designer ? (
              <div>
                <h3 className="text-lg font-bold">Still not right? Ask our designer</h3>
                <p className="text-muted">A SiteZero designer emails you within one business day, talks through what you want, and sends new options until you&apos;re happy. {props.prices.logo ? "Same price." : "Still free."}</p>
                <label className="mt-3 flex flex-col gap-1.5 font-semibold">What would you change?
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1500} rows={3} placeholder="For example: I liked option 2 but want a truck instead of a house, and a darker green." className="rounded-xl border-2 border-line p-3 font-normal" />
                </label>
                <div className="mt-3">{props.live ? productChoice(true) : <p className="text-muted">Put your website live first, then ask our designer.</p>}</div>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-bold">Almost there?</h3>
                <p className="text-muted">{refinesLeft > 0 ? "You've seen both rounds. Tap Refine on the one closest to what you want, say what to change, and get 3 polished versions of it." : "You've seen both rounds. Pick the one closest to what you want."}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
