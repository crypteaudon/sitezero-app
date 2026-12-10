import type { ReactNode } from "react";
import type { Site } from "@/lib/types";
import { buildModel } from "./shared/model";
import { PhoneIcon, StarRow } from "./shared/icons";
import { ContactDetails, Faqs } from "./shared/ContactDetails";
import { RequestForm } from "./shared/RequestForm";
import { Fonts, LocalBusinessJsonLd, MobileCallBar, PoweredBy, PreviewBar, ReviewSource } from "./shared/SiteChrome";

// "Field guide": the pests are drawn as specimen plates, the way a naturalist's guide would
// show them, so a homeowner can point at what they found.
const C = {
  sage: "#EEF2EA",
  forest: "#1F3D2B",
  moss: "#5E7D4A",
  amber: "#D9A21B",
  ink: "#1A1F1A",
};

const serif = { fontFamily: "'Bitter', Georgia, serif" } as const;

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const SPECIMENS: { name: string; latin: string; svg: ReactNode }[] = [
  {
    name: "Ants",
    latin: "Formicidae",
    svg: (
      <g {...S}>
        <circle cx="30" cy="40" r="6" /><ellipse cx="44" cy="40" rx="6" ry="5" /><ellipse cx="62" cy="40" rx="11" ry="8" />
        <path d="M26 35 l-6-9 M28 34 l-2-11" />
        <path d="M42 44 l-6 12 M44 45 l0 13 M47 44 l7 12 M42 36 l-6-11 M44 35 l0-12 M47 36 l7-11" />
      </g>
    ),
  },
  {
    name: "Cockroaches",
    latin: "Blattodea",
    svg: (
      <g {...S}>
        <ellipse cx="50" cy="42" rx="22" ry="12" /><path d="M32 42 H70" /><ellipse cx="25" cy="42" rx="5" ry="6" />
        <path d="M21 38 C10 30 6 24 4 16 M21 46 C10 54 6 60 4 68" />
        <path d="M42 31 l-6-10 M52 30 l2-11 M62 32 l9-8 M42 53 l-6 10 M52 54 l2 11 M62 52 l9 8" />
      </g>
    ),
  },
  {
    name: "Spiders",
    latin: "Araneae",
    svg: (
      <g {...S}>
        <circle cx="50" cy="34" r="6" /><ellipse cx="50" cy="50" rx="9" ry="11" />
        <path d="M44 32 C34 24 28 22 20 26 M44 36 C32 34 24 36 18 44 M56 32 C66 24 72 22 80 26 M56 36 C68 34 76 36 82 44" />
        <path d="M43 40 C32 46 26 52 24 62 M45 44 C38 54 36 62 38 72 M57 40 C68 46 74 52 76 62 M55 44 C62 54 64 62 62 72" />
      </g>
    ),
  },
  {
    name: "Termites",
    latin: "Isoptera",
    svg: (
      <g {...S}>
        <ellipse cx="28" cy="40" rx="7" ry="6" /><rect x="35" y="35" width="10" height="10" rx="4" /><ellipse cx="62" cy="40" rx="17" ry="7" />
        <path d="M22 36 l-8-6 M22 44 l-8 6" />
        <path d="M37 45 l-4 11 M41 46 l0 12 M44 45 l5 11 M37 35 l-4-11 M41 34 l0-12 M44 35 l5-11" />
      </g>
    ),
  },
  {
    name: "Mosquitoes",
    latin: "Culicidae",
    svg: (
      <g {...S}>
        <ellipse cx="36" cy="40" rx="6" ry="5" /><path d="M41 41 L74 48" strokeWidth="5" /><path d="M30 40 L12 44" />
        <path d="M44 38 C50 22 62 16 70 18 C66 28 56 36 46 39" />
        <path d="M40 45 C34 56 28 62 20 70 M44 46 C44 58 42 66 38 74 M48 46 C56 56 60 64 64 72" />
      </g>
    ),
  },
  {
    name: "Mice & rats",
    latin: "Muridae",
    svg: (
      <g {...S}>
        <path d="M24 50 C24 34 40 28 54 30 C66 32 72 42 70 52 Z" /><circle cx="30" cy="34" r="6" /><circle cx="22" cy="44" r="1.5" fill="currentColor" />
        <path d="M70 52 C82 54 88 46 84 38 C82 34 86 30 92 32" />
        <path d="M34 52 v6 M58 52 v6 M16 46 l-8 -2 M16 48 l-8 2" />
      </g>
    ),
  },
];

export default function PestControlTemplate({ site }: { site: Site }) {
  const m = buildModel(site);
  const isPreview = site.status === "preview";

  return (
    <div style={{ fontFamily: "'Karla', system-ui, sans-serif", background: C.sage, color: C.ink }} className="min-h-dvh pb-20 md:pb-0">
      <Fonts href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;700;800&family=Karla:ital,wght@0,400;0,500;0,700;1,400&display=swap" />
      <LocalBusinessJsonLd m={m} site={site} />
      <PreviewBar site={site} name={m.name} />

      <header className="text-white" style={{ background: C.forest }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <span className="text-xl font-bold" style={serif}>{m.name}</span>
          {m.telHref && (
            <a href={m.telHref} className="hidden items-center gap-2 font-bold md:inline-flex">
              <PhoneIcon width={18} height={18} /> {m.phone}
            </a>
          )}
        </div>
      </header>

      <section className="text-white" style={{ background: C.forest }} aria-labelledby="hero-title">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-12 md:grid-cols-[1.4fr_1fr] md:pt-16">
          <div>
            <h1 id="hero-title" className="text-5xl font-extrabold leading-[1.05] md:text-7xl" style={serif}>
              {m.headline ?? `Found something crawling? We can help.`}
            </h1>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-white/80">
              {m.subheadline ?? `${m.name} treats homes${m.city ? ` in and around ${m.city}` : ""} for ants, roaches, termites, rodents and more.`}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              {m.telHref && (
                <a href={m.telHref} className="inline-flex items-center gap-2 rounded-lg px-6 py-4 text-lg font-bold" style={{ background: C.amber, color: C.ink }}>
                  <PhoneIcon /> Call {m.phone}
                </a>
              )}
              <a href="#request" className="font-semibold underline underline-offset-4">Book an inspection</a>
            </div>
          </div>
          {m.rating ? (
            <div className="self-end border-l-2 pl-6" style={{ borderColor: C.amber }}>
              <StarRow rating={m.rating} size={22} className="text-[#D9A21B]" />
              <p className="mt-2 text-4xl font-bold" style={serif}>{m.rating.toFixed(1)} out of 5</p>
              {m.reviewCount ? <p className="mt-1 text-white/70">from {m.reviewCount} Google reviews</p> : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* Specimen plates */}
      <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="pests-title">
        <h2 id="pests-title" className="text-4xl font-extrabold md:text-5xl" style={{ ...serif, color: C.forest }}>Pests we treat</h2>
        <p className="mt-3 max-w-xl text-lg text-black/70">Not sure what you&apos;re dealing with? Find it below, or call and tell us what you found.</p>
        <ul className="mt-10 grid grid-cols-2 border-l border-t md:grid-cols-3" style={{ borderColor: `${C.forest}33` }}>
          {SPECIMENS.map((s, i) => (
            <li key={s.name} className="border-b border-r p-5 md:p-8" style={{ borderColor: `${C.forest}33` }}>
              <span className="text-sm text-black/50">Plate {i + 1}</span>
              <svg viewBox="0 0 100 84" className="mx-auto my-3 h-24 w-auto md:h-28" style={{ color: C.forest }} aria-hidden="true">
                {s.svg}
              </svg>
              <p className="text-xl font-bold" style={serif}>{s.name}</p>
              <p className="text-sm italic text-black/55">{s.latin}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white" aria-labelledby="services-title">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="services-title" className="text-4xl font-extrabold md:text-5xl" style={{ ...serif, color: C.forest }}>Services</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {m.services.map((s) => (
              <div key={s.title} className="border-t-2 pt-4" style={{ borderColor: C.moss }}>
                <dt className="text-xl font-bold" style={serif}>{s.title}</dt>
                <dd className="mt-1 text-lg leading-relaxed text-black/70">{s.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {m.photos.length > 0 && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-5 pt-16 md:grid-cols-3" aria-label="Photos">
          {m.photos.slice(0, 6).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" />
          ))}
        </section>
      )}

      {m.reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="text-4xl font-extrabold md:text-5xl" style={{ ...serif, color: C.forest }}>From our customers</h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {m.reviews.slice(0, 3).map((r, i) => (
              <figure key={i}>
                <StarRow rating={r.rating} className="text-[#D9A21B]" />
                <blockquote className="mt-3 text-xl leading-relaxed" style={serif}>{r.text}</blockquote>
                <figcaption className="mt-3 text-sm text-black/60">{r.author}{r.when && r.when !== "Sample" ? `, ${r.when}` : ""}</figcaption>
              </figure>
            ))}
          </div>
          <ReviewSource m={m} className="mt-8 text-sm text-black/60" />
        </section>
      )}

      <section id="request" style={{ background: C.forest }} className="text-white" aria-labelledby="request-title">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-2">
          <div>
            <h2 id="request-title" className="text-4xl font-extrabold md:text-5xl" style={serif}>Book an inspection</h2>
            <p className="mt-3 max-w-md text-lg text-white/75">Tell us what you&apos;re seeing and where, and we&apos;ll set up a visit.</p>
            <ContactDetails m={m} className="mt-8 space-y-5" iconClass="mt-0.5 shrink-0 text-[#D9A21B]" />
            {m.areas.length > 0 && <p className="mt-8"><strong>Serving</strong> {m.areas.join(", ")}</p>}
          </div>
          <div className="rounded-xl p-6 md:p-8" style={{ background: C.sage, color: C.ink }}>
            <RequestForm
              businessName={m.name}
              phone={m.phone}
              isPreview={isPreview}
              services={m.services.map((s) => s.title)}
              classes={{
                label: "grid gap-1.5 text-sm font-bold",
                field: "w-full rounded-lg border border-[#1F3D2B]/25 bg-white px-3 py-2.5 text-base font-normal focus:outline-2 focus:outline-[#5E7D4A]",
                button: "rounded-lg bg-[#D9A21B] px-5 py-3.5 text-lg font-bold text-[#1A1F1A] hover:bg-[#c8920f]",
                note: "rounded-lg bg-white p-5 text-base",
              }}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-20" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-3xl font-extrabold" style={{ ...serif, color: C.forest }}>Good to know</h2>
        <div className="mt-4">
          <Faqs m={m} itemClass="border-b border-[#1F3D2B]/20 py-4" questionClass="text-lg font-bold" answerClass="mt-2 text-lg leading-relaxed text-black/70" />
        </div>
      </section>

      <footer className="px-5 py-8 text-sm text-white/75" style={{ background: C.forest }}>
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4">
          <p>© {m.name}{m.cityLine ? `, ${m.cityLine}` : ""}</p>
          <PoweredBy />
        </div>
      </footer>

      <MobileCallBar m={m} className="rounded-lg bg-[#D9A21B] px-5 py-4 text-lg font-bold text-[#1A1F1A] shadow-lg" />
    </div>
  );
}
