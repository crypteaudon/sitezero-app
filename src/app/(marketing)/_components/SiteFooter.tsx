import Link from "next/link";
import { SpeedLines, Wordmark } from "../../Wordmark";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/start", label: "Build my site free" },
      { href: "/examples", label: "Examples" },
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
        <p className="mt-14 border-t border-white/10 pt-6 text-sm text-white/50">© SiteZero</p>
      </div>
    </footer>
  );
}
