import type { Site } from "@/lib/types";
import { buildModel } from "./shared/model";
import { CheckIcon, PhoneIcon, PinIcon, StarRow } from "./shared/icons";
import { ContactDetails, Faqs } from "./shared/ContactDetails";
import { RequestForm } from "./shared/RequestForm";
import { Fonts, LocalBusinessJsonLd, MobileCallBar, PoweredBy, PreviewBar, ReviewSource } from "./shared/SiteChrome";

// "Thermostat": the page is split between cold and heat. Cooling services sit on the cool
// side, heating on the warm side, with one phone number in the middle.
const C = {
  night: "#0E2A47",
  cool: "#CFE6F5",
  coolDeep: "#2F7FB8",
  heat: "#F26B1D",
  heatSoft: "#FDE3D3",
  paper: "#F7FAFC",
};

const COOLING = /\b(ac|a\/c|cool|cooling|air|indoor|thermostats?)\b/i;

export default function HvacTemplate({ site }: { site: Site }) {
  const m = buildModel(site);
  const cooling = m.services.filter((s) => COOLING.test(s.title));
  const heating = m.services.filter((s) => !COOLING.test(s.title));
  const isPreview = site.status === "preview";

  return (
    <div
      style={{ fontFamily: "'Barlow', system-ui, sans-serif", color: C.night, background: C.paper }}
      className="min-h-dvh pb-20 md:pb-0"
    >
      <Fonts href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Semi+Condensed:wght@600;700;800&display=swap" />
      <LocalBusinessJsonLd m={m} site={site} />
      <PreviewBar site={site} name={m.name} />

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <span className="text-xl font-bold tracking-tight" style={{ fontFamily: "'Barlow Semi Condensed'" }}>
          {m.name}
        </span>
        {m.telHref && (
          <a
            href={m.telHref}
            className="hidden items-center gap-2 rounded-md px-4 py-2 font-semibold text-white md:inline-flex"
            style={{ background: C.night }}
          >
            <PhoneIcon width={18} height={18} /> {m.phone}
          </a>
        )}
      </header>

      {/* Hero: cold half / warm half */}
      <section className="relative grid overflow-hidden md:grid-cols-2" aria-labelledby="hero-title">
        <div className="px-5 pb-12 pt-14 md:px-12 md:py-24" style={{ background: C.cool }}>
          <p className="text-lg font-semibold" style={{ color: C.coolDeep }}>Too hot?</p>
          <h1
            id="hero-title"
            className="mt-2 max-w-md text-5xl leading-[0.95] font-extrabold md:text-7xl"
            style={{ fontFamily: "'Barlow Semi Condensed'" }}
          >
            {m.headline ?? `Heating and cooling for ${m.city ?? "your"} homes.`}
          </h1>
        </div>
        <div className="flex flex-col justify-end px-5 pb-14 pt-10 md:py-24 md:pl-28 md:pr-12" style={{ background: C.heatSoft }}>
          <p className="text-lg font-semibold" style={{ color: C.heat }}>Too cold?</p>
          <p className="mt-2 max-w-md text-xl leading-snug">
            {m.subheadline ??
              `${m.name} keeps your home comfortable all year, from summer AC repairs to winter furnace calls.`}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            {m.telHref && (
              <a
                href={m.telHref}
                className="inline-flex items-center gap-2 rounded-md px-6 py-4 text-lg font-bold text-white"
                style={{ background: C.heat }}
              >
                <PhoneIcon /> Call {m.phone}
              </a>
            )}
            <a href="#request" className="font-semibold underline underline-offset-4">
              Request a visit
            </a>
          </div>
        </div>
        {/* the "dial" seam between the halves */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 hidden h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-[10px] md:block"
          style={{
            borderColor: C.paper,
            background: `conic-gradient(from 180deg, ${C.coolDeep} 0 50%, ${C.heat} 50% 100%)`,
          }}
        />
      </section>

      {m.rating && (
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-base">
          <span className="inline-flex items-center gap-2" style={{ color: C.heat }}>
            <StarRow rating={m.rating} />
            <strong style={{ color: C.night }}>{m.rating.toFixed(1)}</strong>
          </span>
          {m.reviewCount ? <span>from {m.reviewCount} Google reviews</span> : null}
          {m.cityLine && (
            <span className="inline-flex items-center gap-1.5">
              <PinIcon width={18} height={18} /> {m.cityLine}
            </span>
          )}
        </div>
      )}

      {/* Services split into cooling and heating */}
      <section className="mx-auto max-w-6xl px-5 py-16" aria-labelledby="services-title">
        <h2 id="services-title" className="text-4xl font-extrabold" style={{ fontFamily: "'Barlow Semi Condensed'" }}>
          What we fix, install and maintain
        </h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          {[
            { title: "Cooling", items: cooling, color: C.coolDeep },
            { title: "Heating & year-round", items: heating, color: C.heat },
          ].map((col) => (
            <div key={col.title}>
              <h3 className="border-b-4 pb-2 text-2xl font-bold" style={{ borderColor: col.color, fontFamily: "'Barlow Semi Condensed'" }}>
                {col.title}
              </h3>
              <ul className="mt-2">
                {col.items.map((s) => (
                  <li key={s.title} className="border-b border-black/10 py-5">
                    <p className="text-lg font-semibold">{s.title}</p>
                    <p className="mt-1 text-black/70">{s.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {m.photos.length > 0 && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-5 md:grid-cols-3" aria-label="Photos">
          {m.photos.slice(0, 6).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-md object-cover" />
          ))}
        </section>
      )}

      {m.reviews.length > 0 && (
        <section className="py-16" style={{ background: C.night, color: "white" }} aria-labelledby="reviews-title">
          <div className="mx-auto max-w-6xl px-5">
            <h2 id="reviews-title" className="text-4xl font-extrabold" style={{ fontFamily: "'Barlow Semi Condensed'" }}>
              What neighbors say
            </h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {m.reviews.slice(0, 3).map((r, i) => (
                <figure key={i}>
                  <StarRow rating={r.rating} className="text-[#F26B1D]" />
                  <blockquote className="mt-3 text-lg leading-relaxed">&ldquo;{r.text}&rdquo;</blockquote>
                  <figcaption className="mt-3 text-sm text-white/70">
                    {r.author}
                    {r.when && r.when !== "Sample" ? `, ${r.when}` : ""}
                  </figcaption>
                </figure>
              ))}
            </div>
            <ReviewSource m={m} className="mt-8 text-sm text-white/60" />
          </div>
        </section>
      )}

      <section id="request" className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="text-4xl font-extrabold" style={{ fontFamily: "'Barlow Semi Condensed'" }}>
            Book a visit
          </h2>
          <p className="mt-3 max-w-sm text-lg text-black/70">
            Tell us what&apos;s going on and we&apos;ll get back to you to set up a time.
          </p>
          <ContactDetails m={m} className="mt-8 space-y-5" />
        </div>
        <div className="rounded-lg p-6 md:p-8" style={{ background: C.cool }}>
          <RequestForm
            businessName={m.name}
            phone={m.phone}
            isPreview={isPreview}
            services={m.services.map((s) => s.title)}
            classes={{
              label: "grid gap-1.5 text-sm font-semibold",
              field: "w-full rounded-md border border-[#0E2A47]/25 bg-white px-3 py-2.5 text-base font-normal focus:outline-2 focus:outline-[#2F7FB8]",
              button: "rounded-md bg-[#0E2A47] px-5 py-3.5 text-lg font-bold text-white hover:bg-[#163a60]",
              note: "rounded-md bg-white p-5 text-base",
            }}
          />
        </div>
      </section>

      {m.areas.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pb-16" aria-labelledby="areas-title">
          <h2 id="areas-title" className="text-2xl font-bold" style={{ fontFamily: "'Barlow Semi Condensed'" }}>
            Areas we serve
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-lg">
            {m.areas.map((a) => (
              <li key={a} className="inline-flex items-center gap-1.5">
                <CheckIcon style={{ color: C.coolDeep }} /> {a}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto max-w-3xl px-5 pb-20" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-2xl font-bold" style={{ fontFamily: "'Barlow Semi Condensed'" }}>
          Common questions
        </h2>
        <div className="mt-4 border-t border-black/10">
          <Faqs m={m} itemClass="border-b border-black/10 py-4" questionClass="text-lg font-semibold" answerClass="mt-2 text-black/70" />
        </div>
      </section>

      <footer className="px-5 py-8 text-sm text-white/80" style={{ background: C.night }}>
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4">
          <p>
            © {m.name}
            {m.cityLine ? `, ${m.cityLine}` : ""}
          </p>
          <PoweredBy />
        </div>
      </footer>

      <MobileCallBar m={m} className="rounded-md bg-[#F26B1D] px-5 py-4 text-lg font-bold text-white shadow-lg" />
    </div>
  );
}
