import Link from "next/link";
import { SpeedLines, Wordmark } from "../../Wordmark";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/start", label: "Build my site free" },
      { href: "/#examples", label: "Examples" },
      { href: "/pricing", label: "Pricing" },
      { href: "/audit", label: "Free website audit" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact us" },
      { href: "/contact?topic=remove", label: "Remove a preview" },
      { href: "https://app.mysitezero.com", label: "Customer log in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Wordmark inverse />
            <p className="mt-4 max-w-xs text-white/70">Your website. Already built.</p>
            <SpeedLines className="mt-6 h-5 w-10 text-volt" />
            <a
              href="https://www.facebook.com/mysitezero"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-white/70 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
              </svg>
              Follow us on Facebook
            </a>
          </div>
          {COLUMNS.map((c) => (
            <div key={c.title}>
              <p className="font-bold">{c.title}</p>
              <ul className="mt-4 space-y-3 text-white/70">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-14 border-t border-white/10 pt-6 text-sm text-white/50">© 2026 SiteZero. All rights reserved. Our designs, templates, text and software may not be copied or resold.</p>
      </div>
    </footer>
  );
}
