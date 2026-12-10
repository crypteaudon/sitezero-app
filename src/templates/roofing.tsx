import type { Site } from "@/lib/types";
import { buildModel } from "./shared/model";
import { PhoneIcon, PinIcon, StarRow } from "./shared/icons";
import { ContactDetails, Faqs } from "./shared/ContactDetails";
import { RequestForm } from "./shared/RequestForm";
import { Fonts, LocalBusinessJsonLd, MobileCallBar, PoweredBy, PreviewBar, ReviewSource } from "./shared/SiteChrome";

// "Gable": a roofline cuts across the page. Sections are separated by pitched edges,
// and the inspection is drawn as a labeled roof section rather than a list.
const C = {
  slate: "#2B2F33",
  shingle: "#4A5058",
  orange: "#E8590C",
  sky: "#DCE8F0",
  white: "#FFFFFF",
};

const display = { fontFamily: "'Anton', Impact, sans-serif", letterSpacing: "0.01em" } as const;

function RoofDiagram() {
  // Simple roof section with callouts for what an inspection looks at.
  const callouts = [
    { x: 300, y: 70, label: "Ridge & vents" },
    { x: 190, y: 150, label: "Shingles" },
    { x: 452, y: 140, label: "Flashing" },
    { x: 80, y: 255, label: "Gutters" },
  ];
  return (
    <svg viewBox="0 0 600 300" className="h-auto w-full" role="img" aria-label="Roof diagram showing ridge vents, shingles, flashing and gutters">
      <path d="M40 240 L300 50 L560 240 Z" fill={C.shingle} />
      {Array.from({ length: 7 }, (_, i) => {
        const y = 80 + i * 24;
        const half = ((y - 50) / 190) * 260;
        return <line key={i} x1={300 - half} y1={y} x2={300 + half} y2={y} stroke={C.slate} strokeWidth="3" />;
      })}
      <rect x="420" y="100" width="40" height="70" fill={C.slate} />
      <path d="M414 170 L466 170" stroke={C.orange} strokeWidth="6" />
      <rect x="270" y="40" width="60" height="12" rx="3" fill={C.slate} />
      <path d="M30 240 H570 V256 H30 Z" fill={C.slate} />
      <path d="M40 256 v6 a8 8 0 0 0 8 8 h40" stroke={C.slate} strokeWidth="6" fill="none" />
      {callouts.map((c) => (
        <g key={c.label}>
          <circle cx={c.x} cy={c.y} r="9" fill={C.orange} stroke="white" strokeWidth="3" />
          <text x={c.x + 16} y={c.y + 5} fill="white" fontSize="17" fontWeight="700" fontFamily="'Source Sans 3', sans-serif"
            style={{ paintOrder: "stroke" }} stroke={C.slate} strokeWidth="4">
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function RoofingTemplate({ site }: { site: Site }) {
  const m = buildModel(site);
  const isPreview = site.status === "preview";

  return (
    <div style={{ fontFamily: "'Source Sans 3', system-ui, sans-serif", color: C.slate }} className="min-h-dvh bg-white pb-20 md:pb-0">
      <Fonts href="https://fonts.googleapis.com/css2?family=Anton&family=Source+Sans+3:wght@400;600;700&display=swap" />
      <LocalBusinessJsonLd m={m} site={site} />
      <PreviewBar site={site} name={m.name} />

      {/* Hero: sky above, the gable below it */}
      <section style={{ background: C.sky }} aria-labelledby="hero-title">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
          <span className="text-2xl uppercase" style={display}>{m.name}</span>
          {m.telHref && (
            <a href={m.telHref} className="hidden items-center gap-2 text-lg font-bold md:inline-flex">
              <PhoneIcon /> {m.phone}
            </a>
          )}
        </header>
        <div className="mx-auto max-w-6xl px-5 pb-10 pt-8 md:pt-14">
          <h1 id="hero-title" className="max-w-4xl text-6xl uppercase leading-[0.95] md:text-8xl" style={display}>
            {m.headline ?? `A roof you don't have to worry about${m.city ? ` in ${m.city}` : ""}.`}
          </h1>
        </div>
        <div
          className="text-white"
          style={{ background: C.slate, clipPath: "polygon(0 18%, 50% 0, 100% 18%, 100% 100%, 0 100%)" }}
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-5 pb-14 pt-24 md:grid-cols-[1.2fr_1fr] md:pt-32">
            <p className="max-w-xl text-xl leading-relaxed text-white/85">
              {m.subheadline ?? `${m.name} handles inspections, repairs and full replacements, including help after storms.`}
            </p>
            <div className="flex flex-col items-start gap-4 md:items-end">
              {m.telHref && (
                <a href={m.telHref} className="inline-flex items-center gap-2 px-7 py-4 text-xl font-bold text-white" style={{ background: C.orange }}>
                  <PhoneIcon /> Call {m.phone}
                </a>
              )}
              <a href="#request" className="font-semibold text-white underline underline-offset-4">Request an estimate</a>
              {m.rating ? (
                <span className="inline-flex items-center gap-2 text-white/85">
                  <StarRow rating={m.rating} className="text-[#E8590C]" />
                  {m.rating.toFixed(1)}{m.reviewCount ? ` from ${m.reviewCount} reviews` : ""}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2" aria-labelledby="inspect-title">
        <div className="rounded-sm p-4" style={{ background: C.slate }}>
          <RoofDiagram />
        </div>
        <div>
          <h2 id="inspect-title" className="text-5xl uppercase leading-none" style={display}>What we check</h2>
          <p className="mt-4 text-lg leading-relaxed text-black/70">
            Most roof problems start small. An inspection looks at the ridge and vents, the shingles, the flashing around
            chimneys and walls, and the gutters, so you know what needs attention and what can wait.
          </p>
        </div>
      </section>

      <section style={{ background: C.slate, clipPath: "polygon(0 4%, 50% 0, 100% 4%, 100% 100%, 0 100%)" }} className="text-white" aria-labelledby="services-title">
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-24">
          <h2 id="services-title" className="text-5xl uppercase" style={display}>Services</h2>
          <ul className="mt-10 grid gap-px bg-white/15 md:grid-cols-3">
            {m.services.map((s) => (
              <li key={s.title} className="p-6" style={{ background: C.slate }}>
                <p className="text-2xl uppercase" style={display}>{s.title}</p>
                <p className="mt-2 leading-relaxed text-white/75">{s.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {m.photos.length > 0 && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-2 px-5 pt-16 md:grid-cols-3" aria-label="Project photos">
          {m.photos.slice(0, 6).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
          ))}
        </section>
      )}

      {m.reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="text-5xl uppercase" style={display}>Homeowner reviews</h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {m.reviews.slice(0, 3).map((r, i) => (
              <figure key={i} className="border-l-4 pl-5" style={{ borderColor: C.orange }}>
                <StarRow rating={r.rating} className="text-[#E8590C]" />
                <blockquote className="mt-3 text-lg leading-relaxed">{r.text}</blockquote>
                <figcaption className="mt-3 text-sm text-black/60">{r.author}{r.when && r.when !== "Sample" ? `, ${r.when}` : ""}</figcaption>
              </figure>
            ))}
          </div>
          <ReviewSource m={m} className="mt-8 text-sm text-black/60" />
        </section>
      )}

      <section id="request" style={{ background: C.sky }} aria-labelledby="request-title">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-2">
          <div>
            <h2 id="request-title" className="text-5xl uppercase" style={display}>Get an estimate</h2>
            <p className="mt-3 max-w-md text-lg text-black/70">Tell us about your roof and we&apos;ll set up a time to take a look.</p>
            <ContactDetails m={m} className="mt-8 space-y-5" iconClass="mt-0.5 shrink-0 text-[#E8590C]" />
            {m.areas.length > 0 && (
              <p className="mt-8 flex gap-3">
                <PinIcon className="mt-0.5 shrink-0 text-[#E8590C]" />
                <span><strong>Serving</strong> {m.areas.join(", ")}</span>
              </p>
            )}
          </div>
          <div className="bg-white p-6 md:p-8">
            <RequestForm
              businessName={m.name}
              phone={m.phone}
              isPreview={isPreview}
              services={m.services.map((s) => s.title)}
              classes={{
                label: "grid gap-1.5 text-sm font-bold",
                field: "w-full border-2 border-[#2B2F33]/20 px-3 py-2.5 text-base font-normal focus:border-[#E8590C] focus:outline-none",
                button: "bg-[#E8590C] px-5 py-4 text-xl uppercase text-white hover:bg-[#cf4f0a] [font-family:Anton,Impact,sans-serif]",
                note: "border-l-4 border-[#E8590C] bg-[#DCE8F0] p-5 text-base",
              }}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-20" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-4xl uppercase" style={display}>Roofing questions</h2>
        <div className="mt-6">
          <Faqs m={m} itemClass="border-b-2 border-black/10 py-4" questionClass="text-xl font-bold" answerClass="mt-2 text-lg leading-relaxed text-black/70" />
        </div>
      </section>

      <footer className="px-5 py-8 text-sm text-white/75" style={{ background: C.slate }}>
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4">
          <p>© {m.name}{m.cityLine ? `, ${m.cityLine}` : ""}</p>
          <PoweredBy />
        </div>
      </footer>

      <MobileCallBar m={m} className="bg-[#E8590C] px-5 py-4 text-lg font-bold text-white shadow-lg" />
    </div>
  );
}
