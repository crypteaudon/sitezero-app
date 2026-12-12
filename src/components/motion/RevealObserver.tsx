"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Adds `is-in` to elements marked `data-reveal` as they scroll into view, which plays the
 * CSS entrance in globals.css. Mount once per layout. Elements already on screen when the
 * page loads are shown immediately, so nothing above the fold flickers. Without JavaScript,
 * or with reduced motion turned on, everything is simply visible.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove("motion-ready");
      return;
    }

    const show = (el: Element) => el.classList.add("is-in");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            show(e.target);
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    const scan = () => {
      document.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!root.classList.contains("motion-ready") && r.top < window.innerHeight && r.bottom > 0) {
          // On first load, anything already visible plays its entrance right away.
          requestAnimationFrame(() => show(el));
        }
        io.observe(el);
      });
    };

    scan();
    root.classList.add("motion-ready");

    // Client-side navigation can add new marked elements.
    const mo = new MutationObserver(() => scan());
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
