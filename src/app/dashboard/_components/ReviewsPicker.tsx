"use client";

import { useState } from "react";
import { useDraft } from "./LivePreview";
import { btn } from "./ui";

export interface ReviewOption {
  key: string;
  author: string;
  rating: number;
  text: string;
  when?: string;
}

const MAX = 3;
const card = "rounded-[20px] border border-line bg-white p-6 shadow-[0_1px_2px_rgba(11,27,63,.06),0_8px_24px_rgba(11,27,63,.08)] md:p-8";

/**
 * "Reviews on your site": pick up to three Google reviews and their order. Every design shows
 * three, so with no picks the site shows the first three Google returns. Rendered inside the
 * Content form.
 */
export function ReviewsPicker({ options, initial }: { options: ReviewOption[]; initial: string[] }) {
  const draft = useDraft();
  const [picks, setPicksState] = useState<string[]>(initial.filter((k) => options.some((o) => o.key === k)));
  const setPicks = (next: string[]) => {
    setPicksState(next);
    draft({ featuredReviews: next }, "reviews");
  };
  const byKey = new Map(options.map((o) => [o.key, o]));
  const chosen = picks.map((k) => byKey.get(k)!).filter(Boolean);
  const rest = options.filter((o) => !picks.includes(o.key));

  return (
    <section className={card} aria-labelledby="reviews-edit-title">
      <input type="hidden" name="featuredReviews" value={JSON.stringify(picks)} />
      <h2 id="reviews-edit-title" className="text-xl font-extrabold">Reviews on your site</h2>
      {options.length === 0 ? (
        <p className="mt-2 text-muted">We don&apos;t have any Google reviews with text for your business yet. They show here once Google has them.</p>
      ) : (
        <>
          <p className="mt-1 text-muted">
            {picks.length ? `Your site shows these ${picks.length === 1 ? "review" : `${picks.length} reviews`} in this order.` : "Your site shows the first three reviews from Google. Pick up to three you'd like to show instead."}{" "}
            Your star rating and review count always come from Google.
          </p>

          {chosen.length > 0 && (
            <ol className="mt-5 flex flex-col gap-3">
              {chosen.map((r, i) => (
                <li key={r.key} className="grid gap-3 rounded-2xl border-2 border-electric bg-white p-4 sm:grid-cols-[1fr_auto]">
                  <ReviewText r={r} n={i + 1} />
                  <div className="flex gap-2 sm:flex-col">
                    <button type="button" disabled={i === 0} onClick={() => setPicks(move(picks, i, -1))} className={`${btn.secondary} ${btn.small}`} aria-label={`Move ${r.author}'s review up`}>Up</button>
                    <button type="button" disabled={i === chosen.length - 1} onClick={() => setPicks(move(picks, i, 1))} className={`${btn.secondary} ${btn.small}`} aria-label={`Move ${r.author}'s review down`}>Down</button>
                    <button type="button" onClick={() => setPicks(picks.filter((k) => k !== r.key))} className={`${btn.secondary} ${btn.small}`} aria-label={`Stop showing ${r.author}'s review`}>Remove</button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {rest.length > 0 && (
            <>
              <p className="mt-6 font-bold">{picks.length ? "Other reviews" : "Your Google reviews"}</p>
              <ul className="mt-3 flex flex-col gap-3">
                {rest.map((r) => (
                  <li key={r.key} className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[1fr_auto]">
                    <ReviewText r={r} />
                    <button
                      type="button"
                      disabled={picks.length >= MAX}
                      onClick={() => setPicks([...picks, r.key])}
                      className={`${btn.secondary} ${btn.small} self-start`}
                      aria-label={`Show ${r.author}'s review`}
                    >
                      Show this one
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {picks.length > 0 && (
            <button type="button" onClick={() => setPicks([])} className="mt-5 text-sm font-semibold text-electric underline underline-offset-4">
              Go back to Google&apos;s order
            </button>
          )}
        </>
      )}
    </section>
  );
}

function move(list: string[], i: number, by: number): string[] {
  const next = [...list];
  const [x] = next.splice(i, 1);
  next.splice(i + by, 0, x);
  return next;
}

function ReviewText({ r, n }: { r: ReviewOption; n?: number }) {
  return (
    <div>
      <p className="font-bold">
        {n ? `${n}. ` : ""}
        {r.author}
        <span className="ml-2 text-[#B7791F]" aria-label={`${r.rating} out of 5 stars`}>
          {"★".repeat(Math.round(r.rating))}
        </span>
        {r.when && <span className="ml-2 text-sm font-normal text-muted">{r.when}</span>}
      </p>
      <p className="mt-1 line-clamp-3 text-[15px] text-muted">{r.text}</p>
    </div>
  );
}
