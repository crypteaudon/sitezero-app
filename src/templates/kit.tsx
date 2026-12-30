import type { CSSProperties, ReactNode } from "react";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { readableOn, textOn } from "@/lib/color";
import type { Site } from "@/lib/types";
import { shows, type Photo, type SiteModel } from "./shared/model";
import { ContactDetails, Faqs } from "./shared/ContactDetails";
import { PhoneIcon, StarRow } from "./shared/icons";
import { RequestForm } from "./shared/RequestForm";
import { StickyCall } from "./shared/StickyCall";
import { MobileMenu } from "./shared/MobileMenu";
import { LocalBusinessJsonLd, PoweredBy, PreviewBar, PreviewTerms, ReviewSource } from "./shared/SiteChrome";

/**
 * Shared building blocks for the customer templates. Every template sets a Theme (colors,
 * fonts, radius) as CSS variables, uses these sections for the common parts, and adds its
 * own signature section for its trade.
 */
export interface Theme {
  display: string;
  body: string;
  /** Uppercase display type (roofing) or sentence case */
  displayCase?: "upper" | "normal";
  /** Single-weight display faces (Anton, DM Serif Display) use 400 */
  displayWeight?: number;
  displayTracking?: string;
  colors: {
    bg: string;
    surface: string;
    ink: string;
    muted: string;
    line: string;
    primary: string;
    onPrimary: string;
    accent: string;
    dark: string;
    onDark: string;
  };
  radius: string;
}

/** The design's colors with the owner's brand colors swapped in. */
function brandColors(colors: Theme["colors"], brand: Site["content"]["brand"]): Theme["colors"] {
  if (!brand?.primary) return colors;
  const primary = brand.primary;
  return { ...colors, primary, onPrimary: textOn(primary), accent: brand.accent ?? colors.accent };
}

export function Shell({ theme, site, m, children, businessJsonLd = true }: { theme: Theme; site: Site; m: SiteModel; children: ReactNode; businessJsonLd?: boolean }) {
  const c = brandColors(theme.colors, site.content.brand);
  const vars = {
    "--c-bg": c.bg,
    "--c-surface": c.surface,
    "--c-ink": c.ink,
    "--c-muted": c.muted,
    "--c-line": c.line,
    "--c-primary": c.primary,
    "--c-on-primary": c.onPrimary,
    "--c-accent": c.accent,
    // Brand colors used as text, kept readable on the page background.
    // (Designs' own colors are already checked, so only owner colors are adjusted.)
    "--c-primary-ink": site.content.brand ? readableOn(c.primary, c.bg) : c.primary,
    "--c-on-accent": site.content.brand ? textOn(c.accent) : "#FFFFFF",
    "--c-accent-ink": site.content.brand ? readableOn(c.accent, c.bg, 3) : c.accent,
    "--c-dark": c.dark,
    "--c-on-dark": c.onDark,
    "--radius": theme.radius,
    "--font-display": theme.display,
    "--font-body": theme.body,
    "--display-case": theme.displayCase === "upper" ? "uppercase" : "none",
    "--display-weight": String(theme.displayWeight ?? 800),
    "--display-tracking": theme.displayTracking ?? "-0.02em",
    "--sz-top": site.status === "preview" ? "var(--sz-bar-h)" : "0px",
  } as CSSProperties;

  return (
    <div className="tpl min-h-dvh overflow-x-clip pb-24 md:pb-0" style={vars}>
      {businessJsonLd && <LocalBusinessJsonLd m={m} site={site} />}
      <PreviewBar site={site} name={m.name} />
      {children}
      <PreviewTerms site={site} name={m.name} />
      <RevealObserver />
      {m.telHref && (
        <StickyCall href={m.telHref}>
          <PhoneIcon /> Call {m.phone}
        </StickyCall>
      )}
    </div>
  );
}

export function Header({ m, tone = "light", cta = "Book service", subpage = false }: { m: SiteModel; tone?: "light" | "overlay"; cta?: string; subpage?: boolean }) {
  const overlay = tone === "overlay";
  // On a service page the section links point back to the home page.
  const home = subpage ? m.url : "";
  const links = [
    { href: `${home}#services`, label: "Services" },
    ...(m.reviews.length > 0 && shows(m, "reviews") ? [{ href: `${home}#reviews`, label: "Reviews" }] : []),
    ...(m.areas.length > 0 && shows(m, "areas") ? [{ href: `${home}#areas`, label: "Service area" }] : []),
    { href: "#contact", label: "Contact" },
  ];
  return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-30 text-white" : "sticky top-[var(--sz-top,0px)] z-30 border-b border-[var(--c-line)] bg-[var(--c-bg)]/90 backdrop-blur"}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 md:px-8">
        <a href={subpage ? m.url : "#top"} className="flex min-w-0 items-center gap-3">
          <Brand m={m} overlay={overlay} />
        </a>
        <nav className="hidden items-center gap-7 text-[15px] font-medium lg:flex" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="opacity-80 hover:opacity-100">{l.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {m.telHref && (
            <a href={m.telHref} className={`hidden items-center gap-2 font-semibold md:inline-flex ${overlay ? "" : "text-[var(--c-ink)]"}`}>
              <PhoneIcon width={18} height={18} /> {m.phone}
            </a>
          )}
          <a href="#request" className="btn-primary hidden px-5 py-2.5 text-[15px] sm:inline-flex">{cta}</a>
          <MobileMenu links={links} cta={{ href: "#request", label: cta }} phone={m.phone} telHref={m.telHref} overlay={overlay} />
        </div>
      </div>
    </header>
  );
}

/**
 * The business's logo when we found one on its current website, otherwise its name. Logos sit
 * on a white chip over photos so dark marks stay readable, and white logos sit on a dark chip
 * on light headers. Square marks get the name beside them.
 */
export function Brand({ m, overlay = false, small = false }: { m: SiteModel; overlay?: boolean; small?: boolean }) {
  const name = <span className={`display leading-none ${small ? "text-base text-[var(--c-ink)]" : "text-xl md:text-2xl"}`}>{m.name}</span>;
  if (!m.logo) return name;
  return (
    <>
      <span
        className={
          m.logo.light
            ? overlay ? "" : "rounded-[10px] bg-[var(--c-dark)] px-2.5 py-1.5"
            : overlay ? "rounded-[10px] bg-white px-2.5 py-1.5 shadow-sm" : ""
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={m.logo.src}
          alt={m.logo.icon ? "" : m.name}
          className={`block w-auto object-contain ${small ? "h-7 max-w-[140px]" : m.logo.icon ? "h-10 md:h-12" : "h-10 max-w-[190px] md:h-14 md:max-w-[260px]"}`}
        />
      </span>
      {m.logo.icon && <span className={small ? "" : "sr-only sm:not-sr-only"}>{name}</span>}
    </>
  );
}

/** What the business says about itself, written from its current website. */
export function About({ m, title }: { m: SiteModel; title?: string }) {
  if (!m.about || !shows(m, "about")) return null;
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24" aria-labelledby="about-title">
      <div className="grid gap-8 border-t border-[var(--c-line)] pt-12 md:grid-cols-[1fr_1.6fr] md:gap-12" data-reveal>
        <h2 id="about-title" className="display text-4xl leading-[1.02] md:text-5xl">{title ?? `About ${m.name}`}</h2>
        <p className="max-w-3xl text-xl leading-relaxed md:text-2xl md:leading-relaxed">{m.about}</p>
      </div>
    </section>
  );
}

const WIDTHS = [480, 800, 1200, 1600];

/**
 * Width variants for our two photo sources (Unsplash stock and the Google Places photo proxy),
 * so phones download a phone-sized photo instead of the 1600px original.
 */
function srcSet(src: string): string | undefined {
  if (!/[?&]w=\d+/.test(src) || !(src.startsWith("https://images.unsplash.com/") || src.startsWith("/api/photo"))) return undefined;
  return WIDTHS.map((w) => `${src.replace(/([?&]w=)\d+/, `$1${w}`)} ${w}w`).join(", ");
}

/** A photo, labeled when it's illustrative stock rather than the business's own. */
export function Img({
  photo,
  className = "",
  eager = false,
  fill = false,
  labelPos = "br",
  overlay,
  phoneScrim,
  sizes,
}: {
  photo?: Photo;
  className?: string;
  eager?: boolean;
  fill?: boolean;
  labelPos?: "br" | "tl" | "under-header" | "none";
  overlay?: string;
  /** Extra tint on phones only, where hero text runs across the whole photo */
  phoneScrim?: string;
  /** How wide the photo shows; defaults suit full-bleed (fill) and half-width photos */
  sizes?: string;
}) {
  if (!photo) return null;
  return (
    <figure className={`${fill ? "absolute inset-0" : "relative"} overflow-hidden ${eager ? "kenburns" : ""} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        srcSet={srcSet(photo.src)}
        sizes={sizes ?? (fill ? "100vw" : "(min-width: 768px) 50vw, 100vw")}
        alt={photo.alt}
        decoding="async"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {overlay && <div aria-hidden="true" className="absolute inset-0" style={{ background: overlay }} />}
      {phoneScrim && <div aria-hidden="true" className="absolute inset-0 md:hidden" style={{ background: phoneScrim }} />}
      {photo.stock && labelPos !== "none" && (
        <figcaption
          className={`absolute ${labelPos === "br" ? "bottom-2 right-2" : labelPos === "tl" ? "left-2 top-2" : "right-3 top-20"} rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur`}
        >
          Sample photo
        </figcaption>
      )}
    </figure>
  );
}

export function RatingBadge({ m, tone = "light" }: { m: SiteModel; tone?: "light" | "dark" }) {
  if (!m.rating) return null;
  return (
    <div
      className={`inline-flex items-center gap-3 rounded-full px-4 py-2 text-[15px] ${
        tone === "dark" ? "bg-white/10 text-white ring-1 ring-white/20 backdrop-blur" : "bg-[var(--c-bg)] text-[var(--c-ink)] ring-1 ring-[var(--c-line)]"
      }`}
    >
      <StarRow rating={m.rating} size={16} className="text-[#F5A524]" />
      <span>
        <strong className="font-bold">{m.rating.toFixed(1)}</strong>
        {m.reviewCount ? <span className="opacity-75"> from {m.reviewCount.toLocaleString("en-US")} Google reviews</span> : null}
      </span>
    </div>
  );
}

/**
 * One line of proof under the hero buttons: the Google rating, then up to three facts the
 * business's own website states (or that its Google hours show). Nothing here is written by us.
 */
export function TrustStrip({ m, tone = "light", className = "" }: { m: SiteModel; tone?: "light" | "dark"; className?: string }) {
  const facts = [...(m.spanish ? ["Hablamos español"] : []), ...m.trustFacts, ...(m.openDays ? [m.openDays] : [])].slice(0, 3);
  if (!m.rating && facts.length === 0) return null;
  const dark = tone === "dark";
  const divider = dark ? "border-white/25" : "border-[var(--c-line)]";
  const items = [
    ...(m.rating
      ? [
          <span key="rating" className="flex items-center gap-2">
            <StarRow rating={m.rating} size={15} className="text-[#F5A524]" />
            <span>
              <strong className="font-bold">{m.rating.toFixed(1)}</strong>
              {m.reviewCount ? <span className={dark ? "text-white/75" : "text-[var(--c-muted)]"}> · {m.reviewCount.toLocaleString("en-US")} Google reviews</span> : null}
            </span>
          </span>,
        ]
      : []),
    ...facts.map((f) => (
      <span key={f} className="flex items-center gap-1.5 font-semibold">
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-[var(--c-accent-ink)]" aria-hidden="true">
          <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {f}
      </span>
    )),
  ];
  return (
    <ul className={`flex flex-col items-start gap-y-2 text-[15px] sm:flex-row sm:flex-wrap sm:items-center sm:gap-y-3 ${className}`} aria-label="At a glance">
      {items.map((item, i) => (
        <li key={i} className={i ? `sm:ml-5 sm:border-l sm:pl-5 ${divider}` : ""}>
          {item}
        </li>
      ))}
    </ul>
  );
}

export function CallButton({ m, className = "" }: { m: SiteModel; className?: string }) {
  if (!m.telHref) return null;
  return (
    <a href={m.telHref} className={`btn-primary inline-flex items-center gap-2 px-6 py-4 text-lg ${className}`}>
      <PhoneIcon /> Call {m.phone}
    </a>
  );
}

export function SectionTitle({ id, title, intro, className = "", onDark = false }: { id?: string; title: string; intro?: string; className?: string; onDark?: boolean }) {
  return (
    <div className={className} data-reveal>
      <h2 id={id} className="display text-4xl leading-[1.02] md:text-6xl">{title}</h2>
      {intro && <p className={`mt-4 max-w-xl text-lg leading-relaxed ${onDark ? "text-white/70" : "text-[var(--c-muted)]"}`}>{intro}</p>}
    </div>
  );
}

/** Highlights under the hero: only facts we actually have. */
export function FactsBar({ m }: { m: SiteModel }) {
  const facts = [
    m.rating ? `${m.rating.toFixed(1)} stars on Google` : null,
    m.reviewCount ? `${m.reviewCount.toLocaleString("en-US")} reviews` : null,
    m.open24h ? "Open 24 hours, 7 days" : null,
    m.cityLine ? `Based in ${m.cityLine}` : null,
    m.areas.length > 1 ? `Serving ${m.areas.length} communities` : null,
  ].filter(Boolean) as string[];
  if (facts.length === 0 || !shows(m, "facts")) return null;
  return (
    <div className="border-y border-[var(--c-line)] bg-[var(--c-surface)]">
      <ul className="mx-auto flex max-w-7xl flex-wrap gap-x-10 gap-y-3 px-5 py-5 text-[15px] font-semibold md:px-8">
        {facts.map((f, i) => (
          <li key={f} className="flex items-center gap-2" data-reveal="fade" style={{ "--d": `${i * 90}ms` } as CSSProperties}>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--c-accent)]" />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Google's "G", marking reviews that came from Google. */
function GoogleMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Google review" role="img">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

export function Reviews({ m, title = "What customers say" }: { m: SiteModel; title?: string }) {
  if (m.reviews.length === 0 || !shows(m, "reviews")) return null;
  const fromGoogle = !m.reviewsAreSamples;
  return (
    <section id="reviews" className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="reviews-title">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <h2 id="reviews-title" className="display text-4xl leading-[1.02] md:text-6xl">{title}</h2>
          {m.reviewsAreSamples && <ReviewSource m={m} className="mt-3 text-sm text-[var(--c-muted)]" />}
        </div>
        {m.rating ? (
          <div className="flex items-center gap-5 rounded-[var(--radius)] bg-[var(--c-bg)] p-4 pr-5 shadow-[0_12px_32px_-16px_rgba(0,0,0,.25)] ring-1 ring-[var(--c-line)]" data-reveal="scale">
            <p className="display text-5xl leading-none">{m.rating.toFixed(1)}</p>
            <div>
              <p className="flex items-center gap-2">
                {fromGoogle && <GoogleMark className="h-5 w-5" />}
                <StarRow rating={m.rating} size={17} className="text-[#F5A524]" />
              </p>
              {m.reviewCount ? (
                <p className="mt-1 text-sm text-[var(--c-muted)]">
                  {m.reviewCount.toLocaleString("en-US")} {fromGoogle ? "Google reviews" : "reviews"}
                </p>
              ) : null}
            </div>
            {fromGoogle && m.mapsUrl && (
              <a href={m.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary ml-1 hidden px-4 py-2.5 text-[15px] sm:inline-flex">
                Read all reviews
              </a>
            )}
          </div>
        ) : null}
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {m.reviews.slice(0, 3).map((r, i) => (
          <figure key={i} className="flex flex-col rounded-[var(--radius)] bg-[var(--c-surface)] p-7" data-reveal style={{ "--d": `${i * 120}ms` } as CSSProperties}>
            <figcaption className="flex items-center gap-3">
              <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--c-primary)] text-[17px] font-bold text-[var(--c-on-primary)]">
                {r.author.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <span className="min-w-0 flex-1 text-[15px] font-semibold leading-tight">
                {r.author}
                {r.when && r.when !== "Sample" ? <span className="block text-sm font-normal text-[var(--c-muted)]">{r.when}</span> : null}
              </span>
              {fromGoogle && <GoogleMark className="h-5 w-5 shrink-0" />}
            </figcaption>
            <StarRow rating={r.rating} className="mt-5 text-[#F5A524]" />
            <blockquote className="mt-3 flex-1 text-lg leading-relaxed">&ldquo;{r.text}&rdquo;</blockquote>
          </figure>
        ))}
      </div>
      {fromGoogle && m.mapsUrl && (
        <a href={m.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-8 inline-block font-semibold underline underline-offset-4 sm:hidden">
          Read all reviews on Google
        </a>
      )}
    </section>
  );
}

export function Areas({ m }: { m: SiteModel }) {
  if (m.areas.length === 0 || !shows(m, "areas")) return null;
  return (
    <section id="areas" className="mx-auto max-w-7xl px-5 pb-20 md:px-8" aria-labelledby="areas-title">
      <div className="grid gap-6 rounded-[var(--radius)] border border-[var(--c-line)] p-8 md:grid-cols-[1fr_2fr] md:p-10" data-reveal>
        <h2 id="areas-title" className="display text-3xl leading-tight md:text-4xl">Areas we serve</h2>
        <ul className="flex flex-wrap gap-2.5 self-center">
          {m.areas.map((a) => (
            <li key={a} className="rounded-full bg-[var(--c-surface)] px-4 py-2 text-[15px] font-semibold">{a}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The owner's Spanish section, shown just before the contact section. */
function SpanishSection({ m }: { m: SiteModel }) {
  const es = m.spanish;
  if (!es) return null;
  return (
    <section id="espanol" lang="es" className="bg-[var(--c-surface)]" aria-labelledby="espanol-title">
      <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24">
        <div className="grid gap-10 md:grid-cols-[1fr_1.3fr]">
          <div data-reveal>
            <p className="flex items-center gap-2 text-sm font-semibold text-[var(--c-muted)]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--c-accent)]" />
              En español
            </p>
            <h2 id="espanol-title" className="display mt-3 text-4xl leading-[1.05] md:text-5xl">Hablamos español</h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-[var(--c-muted)]">{es.intro}</p>
            {es.about && <p className="mt-4 max-w-md text-[17px] leading-relaxed">{es.about}</p>}
            <div className="cta-row mt-8 flex flex-wrap gap-3">
              {m.telHref && (
                <a href={m.telHref} className="btn-primary px-6 py-3.5 text-lg">
                  <PhoneIcon /> Llámenos
                </a>
              )}
              <a href="#request" className="inline-flex items-center rounded-[calc(var(--radius)*.6)] px-6 py-3.5 text-lg font-bold ring-2 ring-[var(--c-line)] hover:ring-[var(--c-ink)]">
                Pida una cotización
              </a>
            </div>
            <p className="mt-3 text-sm text-[var(--c-muted)]">Puede escribir su mensaje en español.</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2" data-reveal>
            {es.services.map((s) => (
              <li key={s.title} className="rounded-[var(--radius)] bg-[var(--c-bg)] p-5 ring-1 ring-[var(--c-line)]">
                <p className="font-bold">{s.title}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--c-muted)]">{s.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * The contact section. `cta` is the label on the buttons that lead here; the form card carries the
 * same name so the button and the form match, and those buttons land on the form itself (#request).
 */
export function Contact({ m, title, intro, cta }: { m: SiteModel; title: string; intro: string; cta?: string }) {
  const formTitle = cta ?? title;
  // Don't say the same thing twice when the section heading and the form name match.
  const sectionTitle = formTitle === title ? "Get in touch" : title;
  return (
    <>
    <SpanishSection m={m} />
    <section id="contact" className="bg-[var(--c-dark)] text-[var(--c-on-dark)]" aria-labelledby="contact-title">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-[1fr_1.05fr] md:px-8 md:py-28">
        <div data-reveal>
          <h2 id="contact-title" className="display text-4xl leading-[1.02] md:text-6xl">{sectionTitle}</h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed opacity-75">{intro}</p>
          <ContactDetails m={m} className="mt-10 space-y-6 text-[17px]" termClass="font-semibold" iconClass="mt-0.5 shrink-0 text-[var(--c-accent-ink)]" />
        </div>
        <div id="request" className="scroll-mt-24 rounded-[var(--radius)] bg-[var(--c-bg)] p-6 text-[var(--c-ink)] md:p-9" data-reveal style={{ "--d": "120ms" } as CSSProperties}>
          <h3 className="display text-2xl">{formTitle}</h3>
          <p className="mb-6 mt-1 text-[var(--c-muted)]">
            {m.bookingUrl ? "Pick a time for an estimate, or send a request and we'll get back to you." : "We'll get back to you to set up a time."}
          </p>
          {m.bookingUrl && (
            <>
              <a href={m.bookingUrl} target="_blank" rel="noopener" className="btn-primary mb-6 flex w-full justify-center py-4 text-lg">
                Book an estimate
              </a>
              <p className="mb-4 text-sm font-semibold text-[var(--c-muted)]">Or send a request</p>
            </>
          )}
          <RequestForm
            siteSlug={m.slug}
            businessName={m.name}
            phone={m.phone}
            isPreview={m.isPreview}
            services={m.services.map((s) => s.title)}
            budgets={m.budgets}
            submitLabel={formTitle}
            classes={{
              label: "grid gap-1.5 text-sm font-semibold",
              field:
                "w-full rounded-[calc(var(--radius)*.6)] border border-[var(--c-line)] bg-[var(--c-surface)] px-4 py-3 text-base font-normal focus:border-[var(--c-primary)] focus:bg-[var(--c-bg)] focus:outline-none",
              button: "btn-primary w-full py-4 text-lg",
              note: "rounded-[calc(var(--radius)*.6)] bg-[var(--c-surface)] p-5 text-base",
            }}
          />
        </div>
      </div>
    </section>
    </>
  );
}

export function Faq({ m, title = "Common questions" }: { m: SiteModel; title?: string }) {
  if (!m.faqs.length || !shows(m, "faq")) return null;
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[1fr_1.6fr] md:px-8 md:py-28" aria-labelledby="faq-title">
      <h2 id="faq-title" className="display text-4xl leading-[1.02] md:text-5xl">{title}</h2>
      <div className="border-t border-[var(--c-line)]">
        <Faqs
          m={m}
          itemClass="faq border-b border-[var(--c-line)] py-6"
          questionClass="flex items-center justify-between gap-6 text-xl font-semibold"
          answerClass="mt-3 max-w-2xl text-lg leading-relaxed text-[var(--c-muted)]"
        />
      </div>
    </section>
  );
}

/**
 * A service's name, linked to its own page when the site has service pages. `stretch` makes the
 * whole card around it clickable (the card needs `relative`).
 */
export function ServiceName({ s, stretch }: { s: { title: string; href?: string }; stretch?: boolean }) {
  if (!s.href) return <>{s.title}</>;
  return (
    <a
      href={s.href}
      className={`underline decoration-current/30 decoration-2 underline-offset-[5px] transition-colors hover:decoration-current ${stretch ? "after:absolute after:inset-0 after:content-['']" : ""}`}
    >
      {s.title}
    </a>
  );
}

export function Footer({ m }: { m: SiteModel }) {
  const linked = m.services.filter((s) => s.href);
  return (
    <footer className="border-t border-[var(--c-line)]">
      {linked.length > 0 && (
        <nav aria-label="Services" className="mx-auto max-w-7xl px-5 pt-8 md:px-8">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold">
            {linked.map((s) => (
              <li key={s.slug}>
                <a href={s.href} className="hover:underline">{s.title}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-[var(--c-muted)] md:px-8">
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <span className="flex items-center gap-2.5">
            <Brand m={m} small />
          </span>
          {m.cityLine && <span>{m.cityLine}</span>}
          {m.phone && <a href={m.telHref} className="hover:text-[var(--c-ink)]">{m.phone}</a>}
        </p>
        <PoweredBy />
      </div>
    </footer>
  );
}

/** How a visit works. A real sequence, so the steps are numbered. */
export function Steps({ steps, onDark = false, stacked = false }: { steps: { title: string; body: string }[]; onDark?: boolean; stacked?: boolean }) {
  return (
    <ol id="how-it-works" className={`scroll-mt-32 grid gap-8 ${stacked ? "" : "md:grid-cols-3"}`}>
      {steps.map((s, i) => (
        <li key={s.title} className={`border-t-2 pt-5 ${onDark ? "border-white/25" : "border-[var(--c-ink)]"}`} data-reveal style={{ "--d": `${i * 120}ms` } as CSSProperties}>
          <span className="display text-5xl text-[var(--c-accent-ink)]">{i + 1}</span>
          <p className="mt-3 text-xl font-bold">{s.title}</p>
          <p className={`mt-2 text-[17px] leading-relaxed ${onDark ? "text-white/70" : "text-[var(--c-muted)]"}`}>{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

export const VISIT_STEPS = [
  { title: "Call or send a request", body: "Tell us what's going on, by phone or with the form on this page." },
  { title: "Pick a time", body: "We'll confirm a time that works for you." },
  { title: "We come to you", body: "We take a look, talk you through it and get to work." },
];
