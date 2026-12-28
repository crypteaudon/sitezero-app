import Link from "next/link";
import type React from "react";
import type { ReactNode } from "react";
import type { FaqItem } from "@/lib/marketing";
import { Parallax } from "@/components/motion/Parallax";
import { APP_DOMAIN } from "@/lib/urls";

export const wide = { fontStretch: "112%" } as const;

/** Bold editorial heading in the SiteZero display style. */
export function Heading({ as: Tag = "h2", children, className = "", id }: { as?: "h1" | "h2" | "h3"; children: ReactNode; className?: string; id?: string }) {
  const size =
    Tag === "h1" ? "text-[3.2rem] leading-[0.95] md:text-[5.25rem]" : Tag === "h2" ? "text-4xl leading-[1.02] md:text-6xl" : "text-2xl leading-tight";
  return (
    <Tag id={id} className={`font-extrabold tracking-[-0.03em] text-balance ${size} ${className}`} style={wide}>
      {children}
    </Tag>
  );
}

export function Lede({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`max-w-xl text-xl leading-relaxed text-muted ${className}`}>{children}</p>;
}

export function PrimaryLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center justify-center rounded-xl bg-electric px-6 py-4 text-lg font-bold text-white hover:bg-electric-deep ${className}`}>
      {children}
    </Link>
  );
}

export function SecondaryLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center justify-center rounded-xl px-6 py-4 text-lg font-bold ring-2 ring-navy hover:bg-white ${className}`}>
      {children}
    </Link>
  );
}

/** A sample site in a minimal browser frame. */
export function BrowserFrame({ slug, className = "", eager = false }: { slug: string; className?: string; eager?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[14px] bg-white shadow-[0_30px_60px_-20px_rgba(11,27,63,.35)] ring-1 ring-navy/10 ${className}`}>
      <div className="flex items-center gap-1.5 border-b border-line bg-surface px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="ml-2 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-muted">{APP_DOMAIN || "mysitezero.com"}/s/{slug}</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/samples/${slug}.jpg`} alt="" loading={eager ? "eager" : "lazy"} className="block aspect-[3/2] w-full object-cover object-top" />
    </div>
  );
}

export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="border-t border-line">
      {items.map((f) => (
        <details key={f.q} className="mfaq group border-b border-line py-6" data-reveal="fade">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-xl font-bold">
            {f.q}
            <span aria-hidden="true" className="text-3xl font-normal leading-none text-electric transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Steps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-10 md:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s.title} className="border-t-2 border-navy pt-5" data-reveal style={{ "--d": `${i * 120}ms` } as React.CSSProperties}>
          <span className="text-5xl font-extrabold text-electric" style={wide}>
            {i + 1}
          </span>
          <p className="mt-3 text-xl font-bold">{s.title}</p>
          <p className="mt-2 text-[17px] leading-relaxed text-muted">{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

/** Closing call to action used at the bottom of most pages. */
export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-24 md:px-8">
      <div className="relative overflow-hidden rounded-[28px] bg-electric px-8 py-16 text-white md:px-16 md:py-20" data-reveal="scale">
        <div aria-hidden="true" className="absolute -right-10 top-1/2 hidden -translate-y-1/2 md:block">
          <svg viewBox="0 0 60 30" className="speed-in h-40 w-80 text-white/15">
            <rect x="0" y="0" width="60" height="6" rx="3" fill="currentColor" />
            <rect x="14" y="12" width="46" height="6" rx="3" fill="currentColor" />
            <rect x="28" y="24" width="32" height="6" rx="3" fill="currentColor" />
          </svg>
        </div>
        <Heading className="max-w-2xl">See your website in about a minute.</Heading>
        <p className="mt-5 max-w-lg text-xl text-white/85">Free to build, free to look at. You only pay if you want to keep it.</p>
        <Link href="/start" className="mt-9 inline-flex rounded-xl bg-white px-6 py-4 text-lg font-bold text-navy hover:bg-sky">
          Build my site free
        </Link>
      </div>
    </section>
  );
}

/** Stacked sample sites for heroes: each floats gently and drifts with the pointer. */
export function HeroStack({ frames, className = "" }: { frames: { slug: string; industry: string; pos: string; depth: number; float: "slow" | "med" }[]; className?: string }) {
  return (
    <Parallax className={`relative hidden lg:block ${className}`}>
      {frames.map((f, i) => (
        <div key={f.slug} className={`absolute ${f.pos}`} data-reveal="scale" style={{ "--d": `${150 + i * 140}ms` } as React.CSSProperties}>
          <div className="parallax" style={{ "--depth": `${f.depth}px` } as React.CSSProperties}>
            <div className={f.float === "slow" ? "float-slow" : "float-med"} style={{ animationDelay: `${-i * 1.7}s` }}>
              <BrowserFrame slug={f.slug} eager />
            </div>
          </div>
        </div>
      ))}
    </Parallax>
  );
}
