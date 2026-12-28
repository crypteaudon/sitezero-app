"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import type { PlaceSummary } from "@/lib/places";
import type { Industry } from "@/lib/types";
import { createManualPreview, createPreview, detectLocation, searchBusinesses } from "./actions";

// Every trade we build for, alphabetically.
const INDUSTRY_OPTIONS = Object.values(INDUSTRY_PROFILES)
  .map((p) => ({ value: p.id, label: p.label }))
  .sort((a, b) => a.label.localeCompare(b.label));

type Step = "search" | "details" | "manual" | "building";

const INPUT = "rounded-xl border-2 border-line bg-white px-4 py-3 text-lg font-normal focus:border-electric focus:outline-none";

export function Generator() {
  const [step, setStep] = useState<Step>("search");
  const [query, setQuery] = useState("");
  // Approximate city from the visitor's connection; they can change it.
  const [near, setNear] = useState<string | null>(null);
  const [place, setPlace] = useState("");
  const [editingPlace, setEditingPlace] = useState(false);
  const [results, setResults] = useState<PlaceSummary[] | null>(null);
  const [picked, setPicked] = useState<PlaceSummary | null>(null);
  const [email, setEmail] = useState("");
  const [industry, setIndustry] = useState<Industry | "">("");
  const [company, setCompany] = useState("");
  // "Can't find your business?": details typed in by hand instead of from Google.
  const [manual, setManual] = useState({ name: "", city: "", region: "", phone: "", website: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const emailRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  // When the form appeared, for the spam timing check (set once on mount).
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  /** Scrolls so the whole form sits below the sticky header, if any of it is out of view. */
  function reveal() {
    const el = boxRef.current;
    if (!el) return;
    const card = (el.closest("[data-generator-card]") as HTMLElement | null) ?? el;
    const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    const r = card.getBoundingClientRect();
    const gap = 16;
    const fits = r.height <= window.innerHeight - header - gap * 2;
    if (r.top >= header + gap && (r.bottom <= window.innerHeight - gap || !fits)) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: window.scrollY + r.top - header - gap, behavior: smooth ? "smooth" : "auto" });
  }

  useEffect(() => {
    if (step === "details") emailRef.current?.focus({ preventScroll: true });
    if (step === "manual") document.getElementById("m-name")?.focus({ preventScroll: true });
    if (step !== "search") reveal();
  }, [step]);

  useEffect(() => {
    if (results || error) reveal();
  }, [results, error]);

  useEffect(() => {
    let live = true;
    detectLocation()
      .then((loc) => live && loc && setNear(loc.label))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  function runSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await searchBusinesses(query, place);
      if (!res.ok) return setError(res.error);
      setResults(res.data);
      if (res.data.length === 0)
        setError(place || near ? "No matches on Google. Check the spelling, or change the location." : "No matches on Google. Try adding your city to the location.");
    });
  }

  function pick(place: PlaceSummary) {
    setPicked(place);
    setIndustry(place.industry ?? "");
    setError(null);
    setStep("details");
  }

  function startManual() {
    // Start from what they already typed: the name they searched and the city they searched in.
    const where = (place || near || "").split(",").map((x) => x.trim());
    setManual((m) => ({
      ...m,
      name: m.name || query.trim(),
      city: m.city || (/^\d{5}$/.test(where[0] ?? "") ? "" : (where[0] ?? "")),
      region: m.region || (where[1] ?? "").replace(/\s*\d{5}$/, ""),
    }));
    setPicked(null);
    setError(null);
    setStep("manual");
  }

  function buildManual(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStep("building");
    startTransition(async () => {
      const [res] = await Promise.all([
        createManualPreview({ ...manual, industry, email, company, startedAt: startedAt.current }),
        new Promise((r) => setTimeout(r, 3200)),
      ]);
      if (!res.ok) {
        setStep("manual");
        return setError(res.error);
      }
      window.location.assign(res.data.url);
    });
  }

  function build(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return;
    setError(null);
    setStep("building");
    startTransition(async () => {
      // Let the build sequence play for at least a few seconds so each step is readable.
      const [res] = await Promise.all([
        createPreview({ placeId: picked.placeId, email, industry, company, area: place || near || "", startedAt: startedAt.current }),
        new Promise((r) => setTimeout(r, 3200)),
      ]);
      if (!res.ok) {
        setStep("details");
        return setError(res.error);
      }
      window.location.assign(res.data.url);
    });
  }

  return (
    <div ref={boxRef} className="w-full">
      {step === "search" && (
        <>
          <form onSubmit={runSearch} role="search" className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="biz" className="sr-only">
              Business name and city
            </label>
            <input
              id="biz"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={reveal}
              placeholder="Your business name"
              autoComplete="organization"
              className="min-w-0 flex-1 rounded-xl border-2 border-line bg-surface px-5 py-4 text-lg text-navy placeholder:text-muted/70 focus:border-electric focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-electric px-6 py-4 text-lg font-bold text-white hover:bg-electric-deep disabled:opacity-60"
            >
              {pending ? "Searching…" : "Find my business"}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 text-[15px] text-muted">
            {editingPlace ? (
              <>
                <label htmlFor="place" className="font-semibold text-navy">
                  City or ZIP
                </label>
                <input
                  id="place"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  placeholder={near ?? "e.g. Marietta, GA"}
                  autoComplete="address-level2"
                  className="w-56 rounded-lg border-2 border-line bg-surface px-3 py-1.5 text-navy focus:border-electric focus:bg-white focus:outline-none"
                />
                {near && (
                  <button
                    type="button"
                    onClick={() => {
                      setPlace("");
                      setEditingPlace(false);
                    }}
                    className="font-semibold text-electric underline underline-offset-4"
                  >
                    Use {near}
                  </button>
                )}
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" />
                  <circle cx="12" cy="9" r="2.5" />
                </svg>
                <span>
                  {near ? (
                    <>
                      Searching near <strong className="text-navy">{near}</strong>
                    </>
                  ) : (
                    "Searching all of the US"
                  )}
                </span>
                <button type="button" onClick={() => setEditingPlace(true)} className="font-semibold text-electric underline underline-offset-4">
                  {near ? "Change" : "Add your city"}
                </button>
              </>
            )}
          </div>
          {error && <p role="alert" className="mt-4 font-semibold text-warning">{error}</p>}

          {results && results.length > 0 && (
            <ul className="mt-5 divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line" aria-label="Matching businesses">
              {results.map((r) => (
                <li key={r.placeId}>
                  <button
                    type="button"
                    onClick={() => pick(r)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-sky"
                  >
                    <span>
                      <span className="block text-lg font-semibold text-navy">{r.name}</span>
                      <span className="block text-sm text-muted">{r.address || "Serves customers in their area"}</span>
                    </span>
                    {r.rating ? (
                      <span className="shrink-0 text-sm font-semibold text-navy">
                        ★ {r.rating.toFixed(1)}
                        {r.reviewCount ? ` (${r.reviewCount.toLocaleString("en-US")})` : ""}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {results !== null && (
            <p className="mt-4 text-[15px] text-muted">
              {results.length > 0 ? "Not in the list? " : "Not on Google yet, or can't find it? "}
              <button type="button" onClick={startManual} className="font-semibold text-electric underline underline-offset-4">
                Enter your business details instead
              </button>
            </p>
          )}
        </>
      )}

      {step === "manual" && (
        <form onSubmit={buildManual} className="text-navy">
          <p className="text-2xl font-extrabold">Tell us about your business</p>
          <p className="mt-1 text-muted">We&apos;ll build your site from these details. You can add photos and more after.</p>

          <label className="mt-6 grid gap-1.5 font-semibold">
            Business name
            <input id="m-name" required maxLength={80} autoComplete="organization" value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} className={INPUT} />
          </label>

          <label className="mt-5 grid gap-1.5 font-semibold">
            What kind of business is it?
            <select required value={industry} onChange={(e) => setIndustry(e.target.value as Industry)} className={INPUT}>
              <option value="" disabled>
                Choose one
              </option>
              {INDUSTRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-5 grid grid-cols-[2fr_1fr] gap-3">
            <label className="grid gap-1.5 font-semibold">
              City you work in
              <input required maxLength={60} autoComplete="address-level2" value={manual.city} onChange={(e) => setManual({ ...manual, city: e.target.value })} className={INPUT} />
            </label>
            <label className="grid gap-1.5 font-semibold">
              State
              <input required maxLength={30} autoComplete="address-level1" placeholder="GA" value={manual.region} onChange={(e) => setManual({ ...manual, region: e.target.value })} className={INPUT} />
            </label>
          </div>

          <label className="mt-5 grid gap-1.5 font-semibold">
            Business phone
            <input type="tel" maxLength={30} autoComplete="tel" placeholder="(555) 123-4567" value={manual.phone} onChange={(e) => setManual({ ...manual, phone: e.target.value })} className={INPUT} />
            <span className="text-sm font-normal text-muted">Shown on your site so customers can call. Optional.</span>
          </label>

          <label className="mt-5 grid gap-1.5 font-semibold">
            Current website, if you have one
            <input inputMode="url" maxLength={200} autoComplete="url" placeholder="yourbusiness.com" value={manual.website} onChange={(e) => setManual({ ...manual, website: e.target.value })} className={INPUT} />
            <span className="text-sm font-normal text-muted">We&apos;ll pull your services and logo from it. Optional.</span>
          </label>

          <label className="mt-5 grid gap-1.5 font-semibold">
            Where should we send your site?
            <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.com" className={INPUT} />
            <span className="text-sm font-normal text-muted">We email you the link so you can come back to it. No card needed.</span>
          </label>

          {/* honeypot */}
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="absolute -left-[9999px] h-px w-px opacity-0"
            aria-hidden="true"
          />

          {error && <p role="alert" className="mt-4 font-semibold text-warning">{error}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button type="submit" className="rounded-xl bg-electric px-6 py-4 text-lg font-bold text-white hover:bg-electric-deep">
              Build my site
            </button>
            <button type="button" onClick={() => setStep("search")} className="font-semibold text-muted underline underline-offset-4">
              Back to search
            </button>
          </div>
        </form>
      )}

      {step === "details" && picked && (
        <form onSubmit={build} className="text-navy">
          <p className="text-sm text-muted">Building a site for</p>
          <p className="text-2xl font-extrabold">{picked.name}</p>
          <p className="text-muted">{picked.address || "Serves customers in their area"}</p>

          <label className="mt-6 grid gap-1.5 font-semibold">
            Where should we send your site?
            <input
              ref={emailRef}
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@yourbusiness.com"
              className="rounded-xl border-2 border-line px-4 py-3 text-lg font-normal focus:border-electric focus:outline-none"
            />
            <span className="text-sm font-normal text-muted">We email you the link so you can come back to it. No card needed.</span>
          </label>

          <label className="mt-5 grid gap-1.5 font-semibold">
            What kind of business is it?
            <select
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value as Industry)}
              className="rounded-xl border-2 border-line bg-white px-4 py-3 text-lg font-normal focus:border-electric focus:outline-none"
            >
              <option value="" disabled>
                Choose one
              </option>
              {INDUSTRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          {/* honeypot */}
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="absolute -left-[9999px] h-px w-px opacity-0"
            aria-hidden="true"
          />

          {error && <p role="alert" className="mt-4 font-semibold text-warning">{error}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button type="submit" className="rounded-xl bg-electric px-6 py-4 text-lg font-bold text-white hover:bg-electric-deep">
              Build my site
            </button>
            <button type="button" onClick={() => setStep("search")} className="font-semibold text-muted underline underline-offset-4">
              Pick a different business
            </button>
          </div>
        </form>
      )}

      {step === "building" && (picked || manual.name) && <BuildSequence name={picked?.name ?? manual.name} fromGoogle={Boolean(picked)} />}
    </div>
  );
}

function BuildSequence({ name, fromGoogle }: { name: string; fromGoogle: boolean }) {
  const steps = fromGoogle
    ? [`Found ${name} on Google`, "Pulled in your reviews and hours", "Matched a design to your trade", "Publishing your preview"]
    : [`Set up ${name}`, "Matched a design to your trade", "Wrote your services", "Publishing your preview"];
  const [done, setDone] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setDone((d) => Math.min(d + 1, steps.length)), 750);
    return () => clearInterval(t);
  }, [steps.length]);

  return (
    <div role="status" aria-live="polite">
      <p className="text-2xl font-extrabold text-navy">Building your site…</p>
      <ol className="mt-6 space-y-4">
        {steps.map((s, i) => (
          <li key={s} className={`flex items-center gap-3 text-lg ${i < done ? "text-navy" : "text-muted/60"}`}>
            <span
              aria-hidden="true"
              className={`grid h-7 w-7 place-items-center rounded-full text-sm font-bold ${
                i < done ? "bg-electric text-white" : "ring-2 ring-line"
              }`}
            >
              {i < done ? "✓" : ""}
            </span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}
