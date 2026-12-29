"use client";

import { useState } from "react";
import type { SectionKey } from "@/lib/types";
import { useDraft } from "./LivePreview";
import { btn } from "./ui";

type Faq = { q: string; a: string };
type Step = { title: string; body: string };

export interface SectionsValues {
  faqs: Faq[];
  /** True when the owner has written their own FAQs (otherwise `faqs` are the trade's standard ones) */
  customFaqs: boolean;
  steps: Step[];
  customSteps: boolean;
  hidden: SectionKey[];
  /** The sections this design has, in page order, named as the site shows them */
  choices: { key: SectionKey; label: string }[];
}

const MAX_FAQS = 12;
const MAX_STEPS = 5;
const MIN_STEPS = 2;

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";
const card = "rounded-[20px] border border-line bg-white p-6 shadow-[0_1px_2px_rgba(11,27,63,.06),0_8px_24px_rgba(11,27,63,.08)] md:p-8";

function moveItem<T>(list: T[], i: number, by: number): T[] {
  const next = [...list];
  const [x] = next.splice(i, 1);
  next.splice(i + by, 0, x);
  return next;
}

/**
 * "Sections on your page": which sections show, the FAQs and the "How it works" steps. Rendered
 * inside the Content form, so one Save covers everything.
 */
export function SectionsFields({ initial }: { initial: SectionsValues }) {
  const draft = useDraft();
  const [hidden, setHiddenState] = useState<SectionKey[]>(initial.hidden);
  const [customFaqs, setCustomFaqsState] = useState(initial.customFaqs);
  const [faqs, setFaqsState] = useState<Faq[]>(initial.faqs);
  const [customSteps, setCustomStepsState] = useState(initial.customSteps);
  const [steps, setStepsState] = useState<Step[]>(initial.steps);

  const setHidden = (next: SectionKey[]) => {
    setHiddenState(next);
    draft({ hiddenSections: next });
  };
  const setFaqs = (next: Faq[], on = customFaqs) => {
    setFaqsState(next);
    draft({ faqs: on ? next : [] }, "faq-title");
  };
  const setCustomFaqs = (on: boolean) => {
    setCustomFaqsState(on);
    draft({ faqs: on ? faqs : [] }, "faq-title");
  };
  const setSteps = (next: Step[], on = customSteps) => {
    setStepsState(next);
    draft({ steps: on ? next : [] }, "how-it-works");
  };
  const setCustomSteps = (on: boolean) => {
    setCustomStepsState(on);
    draft({ steps: on ? steps : [] }, "how-it-works");
  };
  const faqHidden = hidden.includes("faq");
  const stepsHidden = hidden.includes("steps");

  return (
    <>
      <input type="hidden" name="hidden" value={JSON.stringify(hidden)} />
      <input type="hidden" name="faqs" value={JSON.stringify(faqs)} />
      <input type="hidden" name="steps" value={JSON.stringify(steps)} />
      {customFaqs && <input type="hidden" name="customFaqs" value="on" />}
      {customSteps && <input type="hidden" name="customSteps" value="on" />}

      <section className={card} aria-labelledby="sections-title">
        <h2 id="sections-title" className="text-xl font-extrabold">Sections on your page</h2>
        <p className="mt-1 text-muted">Turn off any section you don&apos;t want. Your services, request form and contact details always show.</p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {initial.choices.map((c) => {
            const on = !hidden.includes(c.key);
            return (
              <li key={c.key}>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-line px-4 py-3 font-semibold has-[:checked]:border-electric">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setHidden(on ? [...hidden, c.key] : hidden.filter((k) => k !== c.key))}
                    className="h-5 w-5 accent-electric"
                  />
                  {c.label}
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={card} aria-labelledby="faq-edit-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="faq-edit-title" className="text-xl font-extrabold">Common questions</h2>
          {customFaqs && (
            <button
              type="button"
              disabled={faqs.length >= MAX_FAQS || faqHidden}
              onClick={() => setFaqs([...faqs, { q: "", a: "" }])}
              className={`${btn.secondary} ${btn.small}`}
            >
              Add a question
            </button>
          )}
        </div>
        {faqHidden ? (
          <p className="mt-2 text-muted">This section is turned off. Turn it back on above to show your questions.</p>
        ) : !customFaqs ? (
          <>
            <p className="mt-2 text-muted">Your site shows our standard questions for your trade. Write your own to answer what customers really ask you.</p>
            <ul className="mt-4 flex flex-col gap-2">
              {faqs.map((f, i) => (
                <li key={i} className="rounded-xl bg-surface px-4 py-3">
                  <p className="font-semibold">{f.q}</p>
                  <p className="mt-1 text-[15px] text-muted">{f.a}</p>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setCustomFaqs(true)} className={`${btn.primary} ${btn.small} mt-5`}>
              Edit these questions
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 text-muted">Questions show in this order. Leave a question blank to drop it when you save.</p>
            <ol className="mt-5 flex flex-col gap-4">
              {faqs.map((f, i) => (
                <li key={i} className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[1fr_auto]">
                  <div className="flex flex-col gap-3">
                    <label className="sr-only" htmlFor={`faq-q-${i}`}>Question {i + 1}</label>
                    <input
                      id={`faq-q-${i}`}
                      value={f.q}
                      maxLength={160}
                      placeholder="Question"
                      onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))}
                      className={field}
                    />
                    <label className="sr-only" htmlFor={`faq-a-${i}`}>Answer {i + 1}</label>
                    <textarea
                      id={`faq-a-${i}`}
                      value={f.a}
                      maxLength={700}
                      rows={3}
                      placeholder="Answer"
                      onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                      className={field}
                    />
                  </div>
                  <div className="flex gap-2 sm:flex-col">
                    <button type="button" disabled={i === 0} onClick={() => setFaqs(moveItem(faqs, i, -1))} className={`${btn.secondary} ${btn.small}`} aria-label={`Move question ${i + 1} up`}>Up</button>
                    <button type="button" disabled={i === faqs.length - 1} onClick={() => setFaqs(moveItem(faqs, i, 1))} className={`${btn.secondary} ${btn.small}`} aria-label={`Move question ${i + 1} down`}>Down</button>
                    <button type="button" onClick={() => setFaqs(faqs.filter((_, j) => j !== i))} className={`${btn.secondary} ${btn.small}`} aria-label={`Remove question ${i + 1}`}>Remove</button>
                  </div>
                </li>
              ))}
            </ol>
            {faqs.length === 0 && <p className="mt-4 text-muted">No questions yet. Add one, or use the standard questions.</p>}
            <button type="button" onClick={() => setCustomFaqs(false)} className="mt-5 text-sm font-semibold text-electric underline underline-offset-4">
              Use the standard questions instead
            </button>
          </>
        )}
      </section>

      <section className={card} aria-labelledby="steps-edit-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="steps-edit-title" className="text-xl font-extrabold">How it works</h2>
          {customSteps && (
            <button
              type="button"
              disabled={steps.length >= MAX_STEPS || stepsHidden}
              onClick={() => setSteps([...steps, { title: "", body: "" }])}
              className={`${btn.secondary} ${btn.small}`}
            >
              Add a step
            </button>
          )}
        </div>
        {stepsHidden ? (
          <p className="mt-2 text-muted">This section is turned off. Turn it back on above to show it.</p>
        ) : !customSteps ? (
          <>
            <p className="mt-2 text-muted">The steps your design shows now. Change them to match how you actually work.</p>
            <ol className="mt-4 flex flex-col gap-2">
              {steps.map((s, i) => (
                <li key={i} className="rounded-xl bg-surface px-4 py-3">
                  <p className="font-semibold">
                    {i + 1}. {s.title}
                  </p>
                  <p className="mt-1 text-[15px] text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setCustomSteps(true)} className={`${btn.primary} ${btn.small} mt-5`}>
              Edit these steps
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 text-muted">
              {MIN_STEPS} to {MAX_STEPS} steps, shown numbered in this order.
            </p>
            <ol className="mt-5 flex flex-col gap-4">
              {steps.map((s, i) => (
                <li key={i} className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[1fr_auto]">
                  <div className="flex flex-col gap-3">
                    <label className="sr-only" htmlFor={`step-t-${i}`}>Step {i + 1} title</label>
                    <input
                      id={`step-t-${i}`}
                      value={s.title}
                      maxLength={60}
                      placeholder={`Step ${i + 1}`}
                      onChange={(e) => setSteps(steps.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                      className={field}
                    />
                    <label className="sr-only" htmlFor={`step-b-${i}`}>Step {i + 1} details</label>
                    <textarea
                      id={`step-b-${i}`}
                      value={s.body}
                      maxLength={240}
                      rows={2}
                      placeholder="One sentence"
                      onChange={(e) => setSteps(steps.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))}
                      className={field}
                    />
                  </div>
                  <div className="flex gap-2 sm:flex-col">
                    <button type="button" disabled={i === 0} onClick={() => setSteps(moveItem(steps, i, -1))} className={`${btn.secondary} ${btn.small}`} aria-label={`Move step ${i + 1} up`}>Up</button>
                    <button type="button" disabled={i === steps.length - 1} onClick={() => setSteps(moveItem(steps, i, 1))} className={`${btn.secondary} ${btn.small}`} aria-label={`Move step ${i + 1} down`}>Down</button>
                    <button type="button" disabled={steps.length <= MIN_STEPS} onClick={() => setSteps(steps.filter((_, j) => j !== i))} className={`${btn.secondary} ${btn.small}`} aria-label={`Remove step ${i + 1}`}>Remove</button>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setCustomSteps(false)} className="mt-5 text-sm font-semibold text-electric underline underline-offset-4">
              Use the standard steps instead
            </button>
          </>
        )}
      </section>

    </>
  );
}
