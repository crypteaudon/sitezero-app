import type { Site } from "@/lib/types";
import { buildModel } from "./shared/model";
import { PhoneIcon, StarRow } from "./shared/icons";
import { ContactDetails, Faqs } from "./shared/ContactDetails";
import { RequestForm } from "./shared/RequestForm";
import { Fonts, LocalBusinessJsonLd, MobileCallBar, PoweredBy, PreviewBar, ReviewSource } from "./shared/SiteChrome";

// "Panel": services are laid out as a breaker panel with a labeled directory,
// on brushed panel gray with safety yellow used only where it means "act here".
const C = {
  panel: "#E6E7E2",
  steel: "#C7C9C3",
  ink: "#1A1A18",
  yellow: "#FFD21F",
  white: "#FFFFFF",
};

const display = { fontFamily: "'Saira Semi Condensed', system-ui, sans-serif" } as const;
const hazard = `repeating-linear-gradient(135deg, ${C.yellow} 0 18px, ${C.ink} 18px 36px)`;

function Breaker({ index, title, description }: { index: number; title: string; description: string }) {
  return (
    <li className="flex items-start gap-4 border-b border-black/10 py-4 last:border-b-0">
      <span className="w-6 pt-1 text-right text-sm font-semibold tabular-nums text-black/50">{index}</span>
      {/* breaker switch in the "on" position */}
      <span aria-hidden="true" className="mt-0.5 flex h-10 w-7 shrink-0 flex-col items-center justify-start rounded-[5px] p-1" style={{ background: C.ink }}>
        <span className="h-4 w-4 rounded-[3px]" style={{ background: C.steel }} />
      </span>
      <span>
        <span className="block text-xl font-bold leading-tight" style={display}>{title}</span>
        <span className="mt-1 block leading-relaxed text-black/70">{description}</span>
      </span>
    </li>
  );
}

export default function ElectricalTemplate({ site }: { site: Site }) {
  const m = buildModel(site);
  const isPreview = site.status === "preview";
  const half = Math.ceil(m.services.length / 2);

  return (
    <div style={{ fontFamily: "'Saira', system-ui, sans-serif", background: C.panel, color: C.ink }} className="min-h-dvh pb-20 md:pb-0">
      <Fonts href="https://fonts.googleapis.com/css2?family=Saira:wght@400;500;600&family=Saira+Semi+Condensed:wght@600;700;800&display=swap" />
      <LocalBusinessJsonLd m={m} site={site} />
      <PreviewBar site={site} name={m.name} />

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <span className="text-2xl font-extrabold" style={display}>{m.name}</span>
        {m.telHref && (
          <a href={m.telHref} className="hidden items-center gap-2 rounded-md px-4 py-2 font-bold md:inline-flex" style={{ background: C.yellow }}>
            <PhoneIcon width={18} height={18} /> {m.phone}
          </a>
        )}
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 md:pt-16" aria-labelledby="hero-title">
        <h1 id="hero-title" className="max-w-4xl text-5xl font-extrabold leading-[0.98] md:text-[5.5rem]" style={display}>
          {m.headline ?? `Electrical repairs and upgrades${m.city ? ` in ${m.city}` : ""}.`}
        </h1>
        <div className="mt-8 grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-end">
          <p className="max-w-xl text-xl leading-relaxed text-black/75">
            {m.subheadline ?? `From a dead outlet to a panel upgrade or EV charger, ${m.name} can help.`}
          </p>
          <div className="flex flex-col items-start gap-3 md:items-end">
            {m.telHref && (
              <a href={m.telHref} className="inline-flex items-center gap-2 rounded-md px-6 py-4 text-xl font-bold" style={{ background: C.yellow, boxShadow: `0 0 0 3px ${C.ink}` }}>
                <PhoneIcon /> Call {m.phone}
              </a>
            )}
            {m.rating ? (
              <span className="inline-flex items-center gap-2">
                <StarRow rating={m.rating} />
                <strong>{m.rating.toFixed(1)}</strong>
                {m.reviewCount ? <span className="text-black/60">· {m.reviewCount} Google reviews</span> : null}
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="h-5" style={{ background: hazard }} />

      {/* Services as a breaker panel */}
      <section className="py-20" style={{ background: C.ink }} aria-labelledby="services-title">
        <div className="mx-auto max-w-6xl px-5">
          <h2 id="services-title" className="text-4xl font-extrabold text-white md:text-5xl" style={display}>
            What we work on
          </h2>
          <div className="mt-10 rounded-xl p-3 md:p-5" style={{ background: C.steel, boxShadow: "inset 0 2px 0 rgba(255,255,255,.6), 0 20px 40px rgba(0,0,0,.35)" }}>
            <div className="grid gap-3 md:grid-cols-2">
              {[m.services.slice(0, half), m.services.slice(half)].map((col, c) => (
                <ol key={c} className="rounded-lg px-4 md:px-5" style={{ background: C.white }}>
                  {col.map((s, i) => (
                    <Breaker key={s.title} index={c * half + i + 1} title={s.title} description={s.description} />
                  ))}
                </ol>
              ))}
            </div>
          </div>
        </div>
      </section>

      {m.photos.length > 0 && (
        <section className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-5 pt-16 md:grid-cols-3" aria-label="Photos">
          {m.photos.slice(0, 6).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-md object-cover" />
          ))}
        </section>
      )}

      {m.reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-20" aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="text-4xl font-extrabold md:text-5xl" style={display}>Reviews</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {m.reviews.slice(0, 3).map((r, i) => (
              <figure key={i} className="rounded-lg bg-white p-6">
                <StarRow rating={r.rating} />
                <blockquote className="mt-3 text-lg leading-relaxed">{r.text}</blockquote>
                <figcaption className="mt-3 text-sm text-black/60">{r.author}{r.when && r.when !== "Sample" ? `, ${r.when}` : ""}</figcaption>
              </figure>
            ))}
          </div>
          <ReviewSource m={m} className="mt-6 text-sm text-black/60" />
        </section>
      )}

      <section id="request" className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-2" aria-labelledby="request-title">
        <div>
          <h2 id="request-title" className="text-4xl font-extrabold md:text-5xl" style={display}>Schedule an electrician</h2>
          <p className="mt-3 max-w-md text-lg text-black/70">Describe the problem and we&apos;ll get back to you with next steps.</p>
          <ContactDetails m={m} className="mt-8 space-y-5" />
          {m.areas.length > 0 && <p className="mt-8"><strong>Serving</strong> {m.areas.join(", ")}</p>}
        </div>
        <div className="rounded-xl bg-white p-6 md:p-8" style={{ boxShadow: `0 0 0 3px ${C.ink}` }}>
          <RequestForm
            businessName={m.name}
            phone={m.phone}
            isPreview={isPreview}
            services={m.services.map((s) => s.title)}
            classes={{
              label: "grid gap-1.5 text-sm font-semibold",
              field: "w-full rounded-md border-2 border-black/15 px-3 py-2.5 text-base font-normal focus:border-black focus:outline-none",
              button: "rounded-md bg-[#FFD21F] px-5 py-4 text-lg font-bold text-[#1A1A18] shadow-[0_0_0_3px_#1A1A18] hover:bg-[#f5c800]",
              note: "rounded-md bg-[#E6E7E2] p-5 text-base",
            }}
          />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-20" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-3xl font-extrabold" style={display}>Questions</h2>
        <div className="mt-4">
          <Faqs m={m} itemClass="border-b border-black/15 py-4" questionClass="text-lg font-semibold" answerClass="mt-2 leading-relaxed text-black/70" />
        </div>
      </section>

      <div aria-hidden="true" className="h-3" style={{ background: hazard }} />
      <footer className="px-5 py-8 text-sm text-white/75" style={{ background: C.ink }}>
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4">
          <p>© {m.name}{m.cityLine ? `, ${m.cityLine}` : ""}</p>
          <PoweredBy />
        </div>
      </footer>

      <MobileCallBar m={m} className="rounded-md bg-[#FFD21F] px-5 py-4 text-lg font-bold text-[#1A1A18] shadow-[0_0_0_3px_#1A1A18]" />
    </div>
  );
}
