"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { PlaceSummary } from "@/lib/places";
import type { Industry } from "@/lib/types";
import { createPreview, searchBusinesses } from "./actions";

const INDUSTRY_OPTIONS: { value: Industry; label: string }[] = [
  { value: "hvac", label: "Heating & air conditioning" },
  { value: "plumbing", label: "Plumbing" },
  { value: "roofing", label: "Roofing" },
  { value: "electrical", label: "Electrical" },
  { value: "pest-control", label: "Pest control" },
];

type Step = "search" | "details" | "building";

export function Generator() {
  const [step, setStep] = useState<Step>("search");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceSummary[] | null>(null);
  const [picked, setPicked] = useState<PlaceSummary | null>(null);
  const [email, setEmail] = useState("");
  const [industry, setIndustry] = useState<Industry | "">("");
  const [company, setCompany] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "details") emailRef.current?.focus();
  }, [step]);

  function runSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await searchBusinesses(query);
      if (!res.ok) return setError(res.error);
      setResults(res.data);
      if (res.data.length === 0) setError("No matches on Google. Try adding your city, like “Clearline Plumbing Decatur”.");
    });
  }

  function pick(place: PlaceSummary) {
    setPicked(place);
    setIndustry(place.industry ?? "");
    setError(null);
    setStep("details");
  }

  function build(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return;
    setError(null);
    setStep("building");
    startTransition(async () => {
      // Let the build sequence play for at least a few seconds so each step is readable.
      const [res] = await Promise.all([
        createPreview({ placeId: picked.placeId, email, industry, company }),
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
    <div className="w-full max-w-2xl">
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
              placeholder="Business name and city"
              autoComplete="organization"
              className="min-w-0 flex-1 rounded-xl border-2 border-white/20 bg-white px-5 py-4 text-lg text-navy placeholder:text-muted/70 focus:border-volt focus:outline-none"
            />
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-electric px-6 py-4 text-lg font-bold text-white hover:bg-electric-deep disabled:opacity-60"
            >
              {pending ? "Searching…" : "Find my business"}
            </button>
          </form>

          {error && <p role="alert" className="mt-4 text-volt">{error}</p>}

          {results && results.length > 0 && (
            <ul className="mt-6 divide-y divide-white/10 overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/15" aria-label="Matching businesses">
              {results.map((r) => (
                <li key={r.placeId}>
                  <button
                    type="button"
                    onClick={() => pick(r)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-white/10"
                  >
                    <span>
                      <span className="block text-lg font-semibold text-white">{r.name}</span>
                      <span className="block text-sm text-white/65">{r.address}</span>
                    </span>
                    {r.rating ? (
                      <span className="shrink-0 text-sm text-white/80">
                        ★ {r.rating.toFixed(1)}
                        {r.reviewCount ? ` (${r.reviewCount})` : ""}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {step === "details" && picked && (
        <form onSubmit={build} className="rounded-2xl bg-white p-6 text-navy md:p-8">
          <p className="text-sm text-muted">Building a site for</p>
          <p className="text-2xl font-extrabold">{picked.name}</p>
          <p className="text-muted">{picked.address}</p>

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

      {step === "building" && picked && <BuildSequence name={picked.name} />}
    </div>
  );
}

function BuildSequence({ name }: { name: string }) {
  const steps = [`Found ${name} on Google`, "Pulled in your reviews and hours", "Matched a design to your trade", "Publishing your preview"];
  const [done, setDone] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setDone((d) => Math.min(d + 1, steps.length)), 750);
    return () => clearInterval(t);
  }, [steps.length]);

  return (
    <div role="status" aria-live="polite" className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/15 md:p-8">
      <p className="text-2xl font-extrabold text-white">Building your site…</p>
      <ol className="mt-6 space-y-4">
        {steps.map((s, i) => (
          <li key={s} className={`flex items-center gap-3 text-lg ${i < done ? "text-white" : "text-white/40"}`}>
            <span
              aria-hidden="true"
              className={`grid h-7 w-7 place-items-center rounded-full text-sm font-bold ${
                i < done ? "bg-volt text-navy" : "ring-2 ring-white/25"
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
