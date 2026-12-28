"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "../../Wordmark";

/** Customers sign in to the SiteZero app (white-labeled GoHighLevel). */
const LOGIN_URL = "https://app.mysitezero.com";

const LINKS = [
  { href: "/#examples", label: "Examples" },
  { href: "/pricing", label: "Pricing" },
  { href: "/audit", label: "Free audit" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 md:px-8">
        <Link href="/" aria-label="SiteZero home">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 text-[15px] font-semibold lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
              className={pathname === l.href ? "text-electric" : "text-muted hover:text-navy"}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href={LOGIN_URL} className="hidden whitespace-nowrap px-2 py-2.5 text-[15px] font-semibold text-muted hover:text-navy sm:inline">
            Log in
          </a>
          <Link href="/start" className="whitespace-nowrap rounded-xl bg-electric px-4 py-2.5 text-[15px] font-bold text-white hover:bg-electric-deep">
            <span className="sm:hidden">Build free</span>
            <span className="hidden sm:inline">Build my site free</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-line lg:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-line bg-surface px-5 pb-5 lg:hidden">
          <ul className="divide-y divide-line">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="block py-4 text-lg font-semibold">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={LOGIN_URL} className="block py-4 text-lg font-semibold">
                Log in
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
