"use client";

import { useEffect, useRef, useState } from "react";

export interface MenuLink {
  href: string;
  label: string;
}

/** The phone and tablet menu (the header's links are hidden below the lg breakpoint). Closes on tap, Escape or outside tap. */
export function MobileMenu({ links, cta, phone, telHref, overlay }: { links: MenuLink[]; cta: MenuLink; phone?: string | null; telHref?: string | null; overlay: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const close = () => setOpen(false);
  return (
    <div ref={ref} className="relative lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className={`grid size-11 place-items-center rounded-[calc(var(--radius)*.6)] ${overlay ? "bg-black/25 text-white ring-1 ring-white/30 backdrop-blur" : "text-[var(--c-ink)] ring-1 ring-[var(--c-line)]"}`}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav
          id="site-menu"
          aria-label="Main"
          className="absolute right-0 top-full z-50 mt-3 w-[min(18rem,calc(100vw-2.5rem))] rounded-[var(--radius)] bg-[var(--c-bg)] p-2 text-[var(--c-ink)] shadow-[0_18px_40px_rgba(0,0,0,.22)] ring-1 ring-[var(--c-line)]"
        >
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={close} className="block rounded-[calc(var(--radius)*.5)] px-4 py-3 text-[17px] font-semibold hover:bg-[var(--c-surface)]">
                  {l.label}
                </a>
              </li>
            ))}
            {telHref && phone && (
              <li>
                <a href={telHref} onClick={close} className="block rounded-[calc(var(--radius)*.5)] px-4 py-3 text-[17px] font-semibold hover:bg-[var(--c-surface)]">
                  Call {phone}
                </a>
              </li>
            )}
          </ul>
          <a href={cta.href} onClick={close} className="btn-primary mt-2 flex w-full justify-center py-3.5 text-[17px]">
            {cta.label}
          </a>
        </nav>
      )}
    </div>
  );
}
