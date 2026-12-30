import type { SiteModel } from "./model";
import { shows } from "./model";
import { PoweredBy } from "./SiteChrome";

/**
 * Five footer designs, so sites don't all end the same way. Each design (layout) has its own;
 * see footerFor() in model.ts. All use the theme's colors and only facts the site already holds.
 */
export type FooterStyle = "columns" | "band" | "statement" | "card" | "ledger";

type BrandFn = (p: { m: SiteModel; small?: boolean; overlay?: boolean }) => React.ReactNode;

function Links({ m, className = "" }: { m: SiteModel; className?: string }) {
  const items = m.services.slice(0, 6);
  return (
    <ul className={`grid gap-2 ${className}`}>
      {items.map((s) => (
        <li key={s.slug}>{s.href ? <a href={s.href} className="hover:underline">{s.title}</a> : <span>{s.title}</span>}</li>
      ))}
    </ul>
  );
}

function Areas({ m, max = 8 }: { m: SiteModel; max?: number }) {
  if (!m.areas.length || !shows(m, "areas")) return null;
  const list = m.areas.slice(0, max);
  return <p className="leading-relaxed">{list.join(" · ")}{m.areas.length > max ? " and nearby" : ""}</p>;
}

function Hours({ m }: { m: SiteModel }) {
  if (!m.hours.length) return null;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
      {m.hours.map((h) => (
        <div key={h.day} className="contents">
          <dt className="font-semibold">{h.day}</dt>
          <dd>{h.time}</dd>
        </div>
      ))}
    </dl>
  );
}

function Contact({ m, big = false }: { m: SiteModel; big?: boolean }) {
  return (
    <div className={`grid gap-1.5 ${big ? "text-lg" : ""}`}>
      {m.phone && <a href={m.telHref} className="font-bold hover:underline">{m.phone}</a>}
      {m.address ? (
        m.mapsUrl ? <a href={m.mapsUrl} target="_blank" rel="noopener" className="hover:underline">{m.address}</a> : <span>{m.address}</span>
      ) : (
        m.cityLine && <span>{m.cityLine}</span>
      )}
    </div>
  );
}

const Label = ({ children, onDark = false }: { children: React.ReactNode; onDark?: boolean }) => (
  <p className={`mb-3 text-sm font-bold ${onDark ? "text-white/60" : "text-[var(--c-muted)]"}`}>{children}</p>
);

function Bottom({ m, onDark = false }: { m: SiteModel; onDark?: boolean }) {
  return (
    <div className={`mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm ${onDark ? "border-white/15 text-white/60" : "border-[var(--c-line)] text-[var(--c-muted)]"}`}>
      <p>© {m.name}</p>
      <PoweredBy />
    </div>
  );
}

export function SiteFooter({ m, Brand }: { m: SiteModel; Brand: BrandFn }) {
  const style = m.footer;

  // 1. Columns: brand and contact, services, service area, hours.
  if (style === "columns")
    return (
      <footer className="border-t border-[var(--c-line)] bg-[var(--c-surface)] text-[15px]">
        <div className="mx-auto max-w-7xl px-5 py-14 md:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="grid content-start gap-4">
              <div className="flex items-center gap-2.5"><Brand m={m} small /></div>
              <p className="text-[var(--c-muted)]">{m.industryLabel}{m.cityLine ? ` serving ${m.cityLine}` : ""}.</p>
              <Contact m={m} />
            </div>
            <div><Label>Services</Label><Links m={m} /></div>
            <div><Label>Service area</Label><Areas m={m} /></div>
            <div><Label>Hours</Label><Hours m={m} /></div>
          </div>
          <Bottom m={m} />
        </div>
      </footer>
    );

  // 2. Band: one last call to action on the theme's dark color, then a slim row.
  if (style === "band")
    return (
      <footer className="bg-[var(--c-dark)] text-[var(--c-on-dark)]">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="display text-4xl leading-[1.05] md:text-5xl">Ready when you are.</p>
              <p className="mt-3 max-w-xl text-lg text-white/70">{m.name}{m.cityLine ? `, ${m.cityLine}` : ""}. Call or send a request and we&apos;ll get back to you.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {m.phone && <a href={m.telHref} className="btn-primary px-6 py-3.5 text-lg">Call {m.phone}</a>}
              <a href="#request" className="inline-flex items-center rounded-[calc(var(--radius)*.6)] px-6 py-3.5 text-lg font-bold ring-2 ring-white/40 hover:ring-white">Send a request</a>
            </div>
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-[15px] text-white/75">
            <span className="flex items-center gap-2.5 text-white" style={{ "--c-ink": "#FFFFFF" } as React.CSSProperties}><Brand m={m} small overlay /></span>
            {m.services.slice(0, 4).map((s) => (s.href ? <a key={s.slug} href={s.href} className="hover:text-white">{s.title}</a> : <span key={s.slug}>{s.title}</span>))}
          </div>
          <Bottom m={m} onDark />
        </div>
      </footer>
    );

  // 3. Statement: the business name set large, phone beside it, everything else in one line.
  if (style === "statement")
    return (
      <footer className="border-t-4 border-[var(--c-ink)]">
        <div className="mx-auto max-w-7xl px-5 py-14 md:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="display max-w-3xl text-5xl leading-[0.95] md:text-7xl">{m.name}</p>
            {m.phone && <a href={m.telHref} className="display text-3xl text-[var(--c-accent-ink)] hover:underline md:text-4xl">{m.phone}</a>}
          </div>
          <div className="mt-10 grid gap-8 border-t border-[var(--c-line)] pt-8 text-[15px] md:grid-cols-[2fr_1fr]">
            <div><Label>What we do</Label><p className="leading-relaxed">{m.services.map((s) => s.title).slice(0, 8).join(" · ")}</p></div>
            <div><Label>Where</Label>{m.areas.length && shows(m, "areas") ? <Areas m={m} max={6} /> : <Contact m={m} />}</div>
          </div>
          <Bottom m={m} />
        </div>
      </footer>
    );

  // 4. Card: a rounded panel in the accent color, inset from the page edges.
  if (style === "card")
    return (
      <footer className="px-4 pb-6 pt-10 md:px-8">
        <div className="mx-auto max-w-7xl rounded-[calc(var(--radius)*2)] bg-[var(--c-primary)] px-6 py-12 text-[var(--c-on-primary)] md:px-12">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
            <div className="grid content-start gap-4">
              <span className="flex items-center gap-2.5" style={{ "--c-ink": "var(--c-on-primary)" } as React.CSSProperties}><Brand m={m} small overlay /></span>
              <p className="display text-3xl leading-tight">Let&apos;s get your project on the calendar.</p>
              {m.phone && <a href={m.telHref} className="inline-flex w-fit items-center rounded-full bg-white px-5 py-3 font-bold text-[var(--c-ink)] hover:brightness-95">Call {m.phone}</a>}
            </div>
            <div className="text-[15px] opacity-90"><Label onDark>Services</Label><Links m={m} /></div>
            <div className="text-[15px] opacity-90"><Label onDark>Find us</Label><Contact m={m} />{m.areas.length > 0 && shows(m, "areas") && <div className="mt-4"><Areas m={m} max={5} /></div>}</div>
          </div>
          <Bottom m={m} onDark />
        </div>
      </footer>
    );

  // 5. Ledger: a tidy two-column sheet of hours and service area chips.
  return (
    <footer className="border-t border-[var(--c-line)]">
      <div className="mx-auto max-w-7xl px-5 py-14 md:px-8">
        <div className="grid gap-12 md:grid-cols-2">
          <div className="grid content-start gap-5">
            <span className="flex items-center gap-2.5"><Brand m={m} small /></span>
            <Contact m={m} big />
            {m.hours.length > 0 && <div className="max-w-sm rounded-[var(--radius)] border border-[var(--c-line)] p-5 text-[15px]"><Label>Hours</Label><Hours m={m} /></div>}
          </div>
          <div className="grid content-start gap-6 text-[15px]">
            {m.areas.length > 0 && shows(m, "areas") && (
              <div>
                <Label>Proudly serving</Label>
                <ul className="flex flex-wrap gap-2">
                  {m.areas.slice(0, 12).map((a) => <li key={a} className="rounded-full bg-[var(--c-surface)] px-3.5 py-1.5 font-semibold">{a}</li>)}
                </ul>
              </div>
            )}
            <div><Label>Services</Label><Links m={m} className="sm:grid-cols-2" /></div>
          </div>
        </div>
        <Bottom m={m} />
      </div>
    </footer>
  );
}
