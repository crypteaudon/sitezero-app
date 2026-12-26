"use client";

import { useId, useState } from "react";
import { BUDGET_UNSURE } from "../budgets";

interface Props {
  title: string;
  businessName: string;
  phone?: string;
  isPreview: boolean;
  /** First question: what they need (services or situations) */
  needs: string[];
  /** Second question, e.g. "How soon?" with its options */
  ask: { label: string; options: string[] };
  submitLabel: string;
  /** Budget choices (higher-ticket trades) */
  budgets?: string[];
}

/**
 * The Planner hero's request card: two tap-to-choose questions, then name and phone. Starting
 * with easy taps before asking for contact details keeps the card light. On a preview nothing
 * is sent; live sites will hand the same fields to the GoHighLevel form.
 */
export function RequestBuilder({ title, businessName, phone, isPreview, needs, ask, submitLabel, budgets }: Props) {
  const id = useId();
  const [need, setNeed] = useState<string>();
  const [when, setWhen] = useState<string>();
  const [budget, setBudget] = useState<string>();
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="rb-card" role="status" data-no-call-bar>
        <p className="display text-2xl leading-tight">{isPreview ? "This is a preview" : "Request sent"}</p>
        <p className="mt-3 text-[17px] leading-relaxed text-[var(--c-muted)]">
          {isPreview ? (
            <>
              Nothing was sent. This form starts sending requests to {businessName} once they claim this site.
              {phone ? ` For now, call ${phone}.` : ""}
            </>
          ) : (
            <>
              {businessName} has your request{need ? ` for ${need.toLowerCase()}` : ""} and will get back to you soon.
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <form
      className="rb-card"
      data-no-call-bar
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <p className="display text-2xl leading-tight">{title}</p>

      <fieldset className="mt-6">
        <legend className="text-[15px] font-semibold">What do you need?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {[...needs, "Something else"].map((n) => (
            <label key={n} className="rb-chip">
              <input type="radio" name="need" value={n} checked={need === n} onChange={() => setNeed(n)} className="sr-only" />
              {n}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-[15px] font-semibold">{ask.label}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {ask.options.map((o) => (
            <label key={o} className="rb-chip">
              <input type="radio" name="when" value={o} checked={when === o} onChange={() => setWhen(o)} className="sr-only" />
              {o}
            </label>
          ))}
        </div>
      </fieldset>

      {budgets && (
        <fieldset className="mt-6">
          <legend className="text-[15px] font-semibold">Rough budget?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...budgets, BUDGET_UNSURE].map((b) => (
              <label key={b} className="rb-chip">
                <input type="radio" name="budget" value={b} checked={budget === b} onChange={() => setBudget(b)} className="sr-only" />
                {b}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <label className="text-[15px] font-semibold" htmlFor={`${id}-name`}>
          Your name
          <input id={`${id}-name`} required name="name" autoComplete="name" className="rb-field" />
        </label>
        <label className="text-[15px] font-semibold" htmlFor={`${id}-phone`}>
          Phone
          <input id={`${id}-phone`} required name="phone" type="tel" autoComplete="tel" className="rb-field" />
        </label>
      </div>

      <button type="submit" className="btn-primary mt-6 w-full py-4 text-lg">
        {submitLabel}
      </button>
      <p className="mt-3 text-center text-sm text-[var(--c-muted)]">We&apos;ll call you back to talk it through.</p>
    </form>
  );
}
