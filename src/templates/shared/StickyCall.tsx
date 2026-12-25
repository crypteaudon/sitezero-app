"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * The phone-only call bar. It stays out of the way while the hero's own call button is on
 * screen, and while a form is (the contact form, or anything marked data-no-call-bar), so it
 * never doubles up or covers a submit button.
 */
export function StickyCall({ href, children }: { href: string; children: ReactNode }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const top = document.getElementById("top");
    // The first call link actually shown (the header's number is hidden on phones)
    const hero = [...(top?.querySelectorAll('a[href^="tel:"]') ?? [])].find((a) => a.getClientRects().length > 0) ?? top;
    const forms = [...document.querySelectorAll("#contact, [data-no-call-bar]")];
    const seen = new Map<Element, boolean>();
    const update = () => setShow(!(hero && seen.get(hero)) && !forms.some((f) => seen.get(f)));
    if (!hero) update();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target, e.isIntersecting);
      update();
    });
    if (hero) io.observe(hero);
    forms.forEach((f) => io.observe(f));
    return () => io.disconnect();
  }, []);

  return (
    <a
      href={href}
      aria-hidden={!show}
      tabIndex={show ? undefined : -1}
      className={`btn-primary fixed inset-x-3 bottom-3 z-40 flex items-center justify-center gap-2 py-4 text-lg shadow-[0_10px_30px_rgba(0,0,0,.25)] transition-[transform,opacity] duration-300 motion-reduce:transition-none md:hidden ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[calc(100%+1rem)] opacity-0"
      }`}
    >
      {children}
    </a>
  );
}
