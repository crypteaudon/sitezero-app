"use client";

import Link from "next/link";
import { useRef } from "react";
import type { Route } from "next";
import { BrowserFrame } from "./ui";

export interface TradeCard {
  slug: string;
  href: string;
  trade: string;
}

/** One sample per trade, in a row people swipe or scroll sideways. */
export function TradeCarousel({ cards }: { cards: TradeCard[] }) {
  const track = useRef<HTMLUListElement>(null);

  function move(dir: 1 | -1) {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 24 : el.clientWidth * 0.8;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step * 2, behavior: smooth ? "smooth" : "auto" });
  }

  return (
    <div className="relative mt-12">
      <ul
        ref={track}
        aria-label="Sample websites, one for each trade"
        className="-mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-5 px-5 pb-4 [scrollbar-width:thin] md:-mx-8 md:scroll-px-8 md:px-8"
      >
        {cards.map((c) => (
          <li key={c.slug} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[31%]">
            <Link href={c.href as Route} className="group block focus-visible:outline-offset-4">
              <BrowserFrame slug={c.slug} className="transition-transform group-hover:-translate-y-1" />
              <p className="mt-4 text-xl font-bold group-hover:text-electric">{c.trade}</p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end gap-3">
        <button type="button" onClick={() => move(-1)} aria-label="Previous samples" className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-line hover:ring-navy">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <button type="button" onClick={() => move(1)} aria-label="More samples" className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-line hover:ring-navy">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}
