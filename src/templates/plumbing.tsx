import type { ReactNode } from "react";
import type { Site } from "@/lib/types";
import { buildModel } from "./shared/model";
import { PhoneIcon, StarRow } from "./shared/icons";
import { ContactDetails, Faqs } from "./shared/ContactDetails";
import { RequestForm } from "./shared/RequestForm";
import { Fonts, LocalBusinessJsonLd, MobileCallBar, PoweredBy, PreviewBar, ReviewSource } from "./shared/SiteChrome";

// "Copper run": a copper supply line runs down the left edge of the page and each
// section hangs off it with an elbow fitting, like a plumbing run through the house.
const C = {
  deep: "#0B3C49",
  water: "#1FA7C9",
  copper: "#B8733A",
  copperLight: "#E2B48A",
  bg: "#F2F6F7",
};

function Run({ id, title, children, label }: { id?: string; title: string; children: ReactNode; label?: string }) {
  return (
    <section id={id} aria-label={label ?? title} className="relative py-14 pl-10 md:pl-24">
      {/* elbow fitting off the main line */}
      <span
        aria-hidden="true"
        className="absolute left-[11px] top-[4.15rem] h-6 w-8 rounded-bl-xl border-b-[6px] border-l-[6px] md:left-[35px] md:w-12"
        style={{ borderColor: C.copper }}
      />
      <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl" style={{ color: C.deep }}>
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function PlumbingTemplate({ site }: { site: Site }) {
  const m = buildModel(site);
  const isPreview = site.status === "preview";

  return (
    <div style={{ fontFamily: "'Manrope', system-ui, sans-serif", background: C.bg, color: "#13262B" }} className="min-h-dvh pb-20 md:pb-0">
      <Fonts href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" />
      <LocalBusinessJsonLd m={m} site={site} />
      <PreviewBar site={site} name={m.name} />

      <header style={{ background: C.deep }} className="text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <span className="text-lg font-extrabold">{m.name}</span>
          {m.open24h && <span className="hidden text-sm font-semibold md:inline" style={{ color: C.copperLight }}>Open 24 hours, 7 days</span>}
          {m.telHref && (
            <a href={m.telHref} className="hidden items-center gap-2 font-bold md:inline-flex">
              <PhoneIcon width={18} height={18} /> {m.phone}
            </a>
          )}
        </div>
      </header>

      <div className="relative mx-auto max-w-6xl px-5">
        {/* the main copper line */}
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-[16px] top-0 w-[6px] rounded-full md:left-[40px]"
          style={{ background: `linear-gradient(${C.copperLight}, ${C.copper} 30%, ${C.copper})` }}
        />

        {/* Hero, with the shut-off valve at the top of the line */}
        <section className="relative pb-10 pl-10 pt-14 md:pl-24 md:pt-20" aria-labelledby="hero-title">
          <span
            aria-hidden="true"
            className="absolute left-[5px] top-14 grid h-7 w-7 place-items-center rounded-full border-[5px] bg-white md:left-[29px] md:top-20"
            style={{ borderColor: C.copper }}
          >
            <span className="h-1.5 w-4 rounded" style={{ background: C.water }} />
          </span>
          <h1 id="hero-title" className="max-w-3xl text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl" style={{ color: C.deep }}>
            {m.headline ?? `${m.city ? `${m.city}'s` : "Your"} plumber for leaks, clogs and everything in between.`}
          </h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-[#13262B]/80">
            {m.subheadline ?? `Call ${m.name} and talk to someone who can help.`}
            {m.open24h ? " We pick up day and night." : ""}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            {m.telHref && (
              <a href={m.telHref} className="inline-flex items-center gap-2 rounded-full px-7 py-4 text-lg font-bold text-white" style={{ background: C.water }}>
                <PhoneIcon /> Call {m.phone}
              </a>
            )}
            {m.rating ? (
              <span className="inline-flex items-center gap-2 text-base">
                <StarRow rating={m.rating} className="text-[#B8733A]" />
                <span>
                  <strong>{m.rating.toFixed(1)}</strong>
                  {m.reviewCount ? ` · ${m.reviewCount} Google reviews` : ""}
                </span>
              </span>
            ) : null}
          </div>
        </section>

        <Run title="Plumbing services">
          <ul className="grid gap-x-10 md:grid-cols-2">
            {m.services.map((s) => (
              <li key={s.title} className="border-t-2 py-5" style={{ borderColor: `${C.deep}22` }}>
                <p className="text-xl font-bold" style={{ color: C.deep }}>{s.title}</p>
                <p className="mt-1 leading-relaxed text-[#13262B]/75">{s.description}</p>
              </li>
            ))}
          </ul>
        </Run>

        {m.photos.length > 0 && (
          <Run title="On the job">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {m.photos.slice(0, 6).map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
              ))}
            </div>
          </Run>
        )}

        {m.reviews.length > 0 && (
          <Run title="Customer reviews">
            <div className="grid gap-5 md:grid-cols-2">
              {m.reviews.slice(0, 4).map((r, i) => (
                <figure key={i} className="rounded-2xl bg-white p-6" style={{ boxShadow: `inset 0 0 0 1px ${C.deep}18` }}>
                  <StarRow rating={r.rating} className="text-[#B8733A]" />
                  <blockquote className="mt-3 text-lg leading-relaxed">{r.text}</blockquote>
                  <figcaption className="mt-3 text-sm text-[#13262B]/60">{r.author}{r.when && r.when !== "Sample" ? `, ${r.when}` : ""}</figcaption>
                </figure>
              ))}
            </div>
            <ReviewSource m={m} className="mt-5 text-sm text-[#13262B]/60" />
          </Run>
        )}

        <Run id="request" title="Request a plumber">
          <div className="grid gap-10 md:grid-cols-2">
            <div className="rounded-2xl p-6 text-white md:p-8" style={{ background: C.deep }}>
              <RequestForm
                businessName={m.name}
                phone={m.phone}
                isPreview={isPreview}
                services={m.services.map((s) => s.title)}
                classes={{
                  label: "grid gap-1.5 text-sm font-semibold text-white/90",
                  field: "w-full rounded-lg border-0 bg-white px-3 py-2.5 text-base font-normal text-[#13262B] focus:outline-3 focus:outline-[#1FA7C9]",
                  button: "rounded-full bg-[#1FA7C9] px-5 py-3.5 text-lg font-bold text-white hover:bg-[#1890b0]",
                  note: "rounded-lg bg-white/10 p-5 text-base",
                }}
              />
            </div>
            <div>
              <ContactDetails m={m} iconClass="mt-0.5 shrink-0 text-[#B8733A]" />
              {m.areas.length > 0 && (
                <div className="mt-8">
                  <h3 className="font-bold" style={{ color: C.deep }}>Areas we serve</h3>
                  <p className="mt-2 leading-relaxed">{m.areas.join(", ")}</p>
                </div>
              )}
            </div>
          </div>
        </Run>

        <Run title="Questions people ask">
          <Faqs
            m={m}
            itemClass="max-w-3xl border-t-2 py-4 [border-color:#0B3C4922]"
            questionClass="text-lg font-bold text-[#0B3C49]"
            answerClass="mt-2 leading-relaxed text-[#13262B]/75"
          />
        </Run>
      </div>

      <footer className="mt-6 px-5 py-8 text-sm text-white/80" style={{ background: C.deep }}>
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4">
          <p>© {m.name}{m.cityLine ? `, ${m.cityLine}` : ""}</p>
          <PoweredBy />
        </div>
      </footer>

      <MobileCallBar m={m} className="rounded-full bg-[#1FA7C9] px-5 py-4 text-lg font-bold text-white shadow-lg" />
    </div>
  );
}
