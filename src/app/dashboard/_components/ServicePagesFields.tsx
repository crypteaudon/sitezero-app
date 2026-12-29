"use client";

import { useState, useTransition } from "react";
import type { ServicePageContent } from "@/lib/types";
import { writeMissingPages } from "../actions";
import { useDraft } from "./LivePreview";
import { btn } from "./ui";

export interface ServicePageItem {
  slug: string;
  title: string;
  page?: ServicePageContent;
}

const MAX_SECTIONS = 6;
const MAX_FAQS = 6;
const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";
const card = "rounded-[20px] border border-line bg-white p-6 shadow-[0_1px_2px_rgba(11,27,63,.06),0_8px_24px_rgba(11,27,63,.08)] md:p-8";

function moveItem<T>(list: T[], i: number, by: number): T[] {
  const next = [...list];
  const [x] = next.splice(i, 1);
  next.splice(i + by, 0, x);
  return next;
}

/**
 * Service pages (Site + Leads and Site + AI): each service's intro, sections and questions.
 * Rendered inside the Content form; the preview switches to the page being edited.
 */
export function ServicePagesFields({ items }: { items: ServicePageItem[] }) {
  const draft = useDraft();
  const [pages, setPagesState] = useState<Record<string, ServicePageContent>>(() =>
    Object.fromEntries(items.filter((i) => i.page).map((i) => [i.slug, i.page!])),
  );
  const [writing, startWriting] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const missing = items.filter((i) => !pages[i.slug]);

  const setPage = (slug: string, page: ServicePageContent, anchor = "top") => {
    const next = { ...pages, [slug]: page };
    setPagesState(next);
    draft({ servicePages: next }, anchor, `/edit-preview/services/${slug}`);
  };

  return (
    <section className={card} aria-labelledby="pages-edit-title">
      <input type="hidden" name="servicePages" value={JSON.stringify(pages)} />
      <h2 id="pages-edit-title" className="text-xl font-extrabold">Service pages</h2>
      <p className="mt-1 text-muted">Each service has its own page on your site. Open one to change its words. The preview shows the page you&apos;re editing.</p>

      {missing.length > 0 && (
        <div className="mt-5 rounded-xl bg-sky/60 p-4">
          <p className="font-semibold">
            {missing.length === items.length ? "Your service pages haven't been written yet." : `${missing.map((m) => m.title).join(", ")} ${missing.length === 1 ? "doesn't" : "don't"} have page text yet.`}
          </p>
          <p className="mt-1 text-[15px] text-muted">Until then those pages show the short description from your services list. We can write a first draft for you to edit.</p>
          <button
            type="button"
            disabled={writing}
            onClick={() =>
              startWriting(async () => {
                const res = await writeMissingPages().catch(() => ({ status: "error" as const, message: "That didn't start. Try again in a minute." }));
                setNote(res.message ?? null);
              })
            }
            className={`${btn.secondary} ${btn.small} mt-3`}
          >
            {writing ? "Starting…" : "Write them for me"}
          </button>
          {note && (
            <p role="status" className="mt-2 text-sm font-semibold">
              {note}
            </p>
          )}
        </div>
      )}

      <ul className="mt-5 flex flex-col gap-3">
        {items
          .filter((i) => pages[i.slug])
          .map(({ slug, title }) => {
            const p = pages[slug];
            return (
              <li key={slug}>
                <details className="group rounded-2xl border border-line bg-surface">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold">
                    {title}
                    <span className="text-sm font-semibold text-electric group-open:hidden">Edit</span>
                    <span className="hidden text-sm font-semibold text-electric group-open:inline">Close</span>
                  </summary>
                  <div className="flex flex-col gap-5 border-t border-line p-5">
                    <label className="block">
                      <span className="mb-1.5 block font-bold">Opening paragraph</span>
                      <textarea value={p.intro} maxLength={600} rows={3} onChange={(e) => setPage(slug, { ...p, intro: e.target.value })} className={field} />
                    </label>

                    <div>
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <p className="font-bold">Sections</p>
                        <button
                          type="button"
                          disabled={p.sections.length >= MAX_SECTIONS}
                          onClick={() => setPage(slug, { ...p, sections: [...p.sections, { heading: "", body: "" }] })}
                          className={`${btn.secondary} ${btn.small}`}
                        >
                          Add a section
                        </button>
                      </div>
                      <ol className="mt-3 flex flex-col gap-3">
                        {p.sections.map((sec, i) => (
                          <li key={i} className="grid gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-[1fr_auto]">
                            <div className="flex flex-col gap-2">
                              <label className="sr-only" htmlFor={`${slug}-h-${i}`}>Section {i + 1} heading</label>
                              <input
                                id={`${slug}-h-${i}`}
                                value={sec.heading}
                                maxLength={90}
                                placeholder="Heading"
                                onChange={(e) => setPage(slug, { ...p, sections: p.sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)) })}
                                className={field}
                              />
                              <label className="sr-only" htmlFor={`${slug}-b-${i}`}>Section {i + 1} text</label>
                              <textarea
                                id={`${slug}-b-${i}`}
                                value={sec.body}
                                maxLength={2000}
                                rows={4}
                                placeholder="Text. Leave a blank line between paragraphs."
                                onChange={(e) => setPage(slug, { ...p, sections: p.sections.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })}
                                className={field}
                              />
                            </div>
                            <div className="flex gap-2 sm:flex-col">
                              <button type="button" disabled={i === 0} onClick={() => setPage(slug, { ...p, sections: moveItem(p.sections, i, -1) })} className={`${btn.secondary} ${btn.small}`} aria-label={`Move section ${i + 1} up`}>Up</button>
                              <button type="button" disabled={i === p.sections.length - 1} onClick={() => setPage(slug, { ...p, sections: moveItem(p.sections, i, 1) })} className={`${btn.secondary} ${btn.small}`} aria-label={`Move section ${i + 1} down`}>Down</button>
                              <button type="button" onClick={() => setPage(slug, { ...p, sections: p.sections.filter((_, j) => j !== i) })} className={`${btn.secondary} ${btn.small}`} aria-label={`Remove section ${i + 1}`}>Remove</button>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <p className="font-bold">Questions on this page</p>
                        <button
                          type="button"
                          disabled={p.faqs.length >= MAX_FAQS}
                          onClick={() => setPage(slug, { ...p, faqs: [...p.faqs, { q: "", a: "" }] }, "faq-title")}
                          className={`${btn.secondary} ${btn.small}`}
                        >
                          Add a question
                        </button>
                      </div>
                      {p.faqs.length === 0 && <p className="mt-2 text-[15px] text-muted">None yet: this page shows your site&apos;s common questions instead.</p>}
                      <ol className="mt-3 flex flex-col gap-3">
                        {p.faqs.map((f, i) => (
                          <li key={i} className="grid gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-[1fr_auto]">
                            <div className="flex flex-col gap-2">
                              <label className="sr-only" htmlFor={`${slug}-q-${i}`}>Question {i + 1}</label>
                              <input
                                id={`${slug}-q-${i}`}
                                value={f.q}
                                maxLength={160}
                                placeholder="Question"
                                onChange={(e) => setPage(slug, { ...p, faqs: p.faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) }, "faq-title")}
                                className={field}
                              />
                              <label className="sr-only" htmlFor={`${slug}-a-${i}`}>Answer {i + 1}</label>
                              <textarea
                                id={`${slug}-a-${i}`}
                                value={f.a}
                                maxLength={700}
                                rows={2}
                                placeholder="Answer"
                                onChange={(e) => setPage(slug, { ...p, faqs: p.faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) }, "faq-title")}
                                className={field}
                              />
                            </div>
                            <div className="flex gap-2 sm:flex-col">
                              <button type="button" disabled={i === 0} onClick={() => setPage(slug, { ...p, faqs: moveItem(p.faqs, i, -1) }, "faq-title")} className={`${btn.secondary} ${btn.small}`} aria-label={`Move question ${i + 1} up`}>Up</button>
                              <button type="button" disabled={i === p.faqs.length - 1} onClick={() => setPage(slug, { ...p, faqs: moveItem(p.faqs, i, 1) }, "faq-title")} className={`${btn.secondary} ${btn.small}`} aria-label={`Move question ${i + 1} down`}>Down</button>
                              <button type="button" onClick={() => setPage(slug, { ...p, faqs: p.faqs.filter((_, j) => j !== i) }, "faq-title")} className={`${btn.secondary} ${btn.small}`} aria-label={`Remove question ${i + 1}`}>Remove</button>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
      </ul>
    </section>
  );
}
