"use client";

import { useState, type ReactNode } from "react";

/** One code in the list: Edit and Delete links in the top right open their forms under it. */
export function CodeRow({ head, children, edit, remove, code }: { head: ReactNode; children: ReactNode; edit: ReactNode; remove: ReactNode; code: string }) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const toggle = (which: "edit" | "delete") => setOpen((o) => (o === which ? null : which));
  const link = (which: "edit" | "delete", text: string, tone: string) => (
    <button
      type="button"
      aria-expanded={open === which}
      aria-label={`${text} ${code}`}
      onClick={() => toggle(which)}
      className={`text-sm font-semibold underline-offset-4 hover:underline ${tone} ${open === which ? "underline" : ""}`}
    >
      {open === which ? "Close" : text}
    </button>
  );
  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">{head}</div>
        <div className="flex shrink-0 items-center gap-3">
          {link("edit", "Edit", "text-electric-deep")}
          {link("delete", "Delete", "text-danger")}
        </div>
      </div>
      {children}
      {open === "edit" && <div className="mt-1 rounded-xl border border-line p-3">{edit}</div>}
      {open === "delete" && <div className="mt-1 rounded-xl border border-line p-3">{remove}</div>}
    </li>
  );
}
