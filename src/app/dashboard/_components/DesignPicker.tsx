"use client";

import { useState, useTransition } from "react";
import { chooseDesign, type ActionState } from "../actions";

export interface DesignOption {
  index: number;
  name: string;
  thumb: string;
}

/** Choose one of the trade's designs. Saves straight away; the live site changes at once. */
export function DesignPicker({ options, current }: { options: DesignOption[]; current: number }) {
  const [chosen, setChosen] = useState(current);
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [pending, start] = useTransition();

  const pick = (index: number) => {
    if (index === chosen || pending) return;
    const before = chosen;
    setChosen(index);
    start(async () => {
      const result = await chooseDesign(index);
      if (result.status === "error") setChosen(before);
      setState(result);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {options.map((o) => {
          const on = o.index === chosen;
          return (
            <li key={o.index}>
              <button
                type="button"
                onClick={() => pick(o.index)}
                aria-pressed={on}
                disabled={pending}
                className={`group block w-full overflow-hidden rounded-[14px] border-2 bg-white text-left transition-colors ${on ? "border-electric" : "border-line hover:border-navy/40"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.thumb} alt="" loading="lazy" className="block aspect-[3/2] w-full object-cover object-top" />
                <span className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-bold">
                  {o.name}
                  {on && <span className="shrink-0 whitespace-nowrap rounded-full bg-sky px-2 py-0.5 text-xs text-electric-deep">In use</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" aria-live="polite" className={`min-h-6 text-sm ${state.status === "error" ? "text-danger" : "text-muted"}`}>
        {pending ? "Changing your design…" : state.message ?? "Pictures show sample businesses. Your site keeps your own details."}
      </p>
    </div>
  );
}
