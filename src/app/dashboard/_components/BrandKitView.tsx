import { DONTS, DOS, ILLUSTRATION_STYLE, brandFaq, iconLibrary, kitColors, kitTypography, logoRules, pairings, photoGuide, type BrandSource } from "@/lib/logo/brand";
import { drawLogo } from "@/lib/logo/draw";
import { TEMPLATES, signatureHtml } from "@/lib/logo/templates";

const FILE_BY_VARIANT = { primary: "logo-primary", dark: "logo-for-dark-backgrounds", icon: "logo-icon", "mono-black": "logo-black", "mono-white": "logo-white" } as const;

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-[20px] border border-line bg-white p-6 md:p-8">
      <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
      {intro && <p className="mt-1 max-w-2xl text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
const Dl = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} className="inline-flex min-h-9 items-center rounded-lg border-2 border-line px-3 text-sm font-bold text-navy hover:border-navy">
    {children}
  </a>
);
const List = ({ items }: { items: string[] }) => (
  <ul className="grid gap-1.5">
    {items.map((x) => (
      <li key={x} className="flex gap-2"><span aria-hidden="true" className="mt-0.5 text-success">✓</span>{x}</li>
    ))}
  </ul>
);

/** The brand kit page: shown to Brand kit owners, and as a labeled sample for a made-up business. */
export function BrandKitView({ src }: { src: BrandSource }) {
  const c = src.config;
  const base = `/api/logo/${src.sample ? "sample-kit" : src.slug}`;
  const colors = kitColors(c);
  const pairs = pairings(c);
  const type = kitTypography(c);
  const rules = logoRules(c);
  const photo = photoGuide(src.industry);
  const icons = iconLibrary(src.industry);
  const fontHref = `https://fonts.googleapis.com/css2?${type.families.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;700;800;900`).join("&")}&display=swap`;
  const signature = signatureHtml(src, `${base}/logo-primary.png`);
  const nav = [
    ["logos", "Logos"], ["colors", "Colors"], ["type", "Typography"], ["media", "Photos and icons"], ["templates", "Templates"], ["voice", "Voice"], ["rules", "Do's and don'ts"], ["faq", "FAQ"], ["contact", "Contact"],
  ];

  return (
    <div className="flex flex-col gap-6">
      <link rel="stylesheet" href={fontHref} precedence="default" />
      <header className="rounded-[20px] bg-navy p-6 text-white md:p-8">
        {src.sample && <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-bold">Sample brand kit for a made-up business</p>}
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="rounded-2xl bg-white p-5" dangerouslySetInnerHTML={{ __html: drawLogo(c).svg.replace("<svg ", '<svg style="max-width:100%;height:auto;max-height:110px" ') }} />
          <div className="flex flex-col items-start gap-3">
            <p className="text-lg font-semibold">{src.name} brand kit</p>
            <a href={`${base}/brand-kit.zip`} className="inline-flex min-h-11 items-center rounded-xl bg-electric px-6 font-bold text-white hover:bg-electric-deep">Download everything (.zip)</a>
          </div>
        </div>
        <nav aria-label="Brand kit sections" className="mt-6 flex flex-wrap gap-2">
          {nav.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="rounded-full border border-white/30 px-3 py-1 text-sm font-semibold hover:bg-white/10">{label}</a>
          ))}
        </nav>
      </header>

      <Section id="logos" title="Logos" intro="Every version you'll need. SVG for print, signs and vehicles; PNG (transparent background) for web, social and documents.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rules.versions.map((v) => {
            const dark = v.id === "dark" || v.id === "mono-white";
            const svg = drawLogo(c, v.id as keyof typeof FILE_BY_VARIANT).svg.replace("<svg ", '<svg style="max-width:100%;height:auto;max-height:120px" ');
            const f = FILE_BY_VARIANT[v.id as keyof typeof FILE_BY_VARIANT];
            return (
              <figure key={v.id} className="flex flex-col overflow-hidden rounded-2xl border border-line">
                <div className="flex min-h-40 items-center justify-center p-6" style={{ background: dark ? c.ink : "#FFFFFF" }} dangerouslySetInnerHTML={{ __html: svg }} />
                <figcaption className="flex flex-1 flex-col gap-2 border-t border-line p-4">
                  <strong>{v.name}</strong>
                  <span className="text-sm text-muted">{v.use}</span>
                  <span className="mt-auto flex gap-2 pt-1"><Dl href={`${base}/${f}.svg?download`}>SVG</Dl><Dl href={`${base}/${f}.png?download`}>PNG</Dl></span>
                </figcaption>
              </figure>
            );
          })}
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-lg font-bold">Minimum size</h3>
            <div className="mt-2"><List items={rules.minimum} /></div>
          </div>
          <div>
            <h3 className="text-lg font-bold">Clear space</h3>
            <p className="mt-2 text-muted">{rules.clearSpace}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${base}/clear-space.png`} alt="The logo with a dashed box showing the clear space around it" className="mt-3 w-full max-w-md rounded-xl border border-line" loading="lazy" />
          </div>
        </div>
      </Section>

      <Section id="colors" title="Colors" intro="Use HEX on screens and CMYK in print. Ask your printer for a proof before a big order; screens and ink show color a little differently.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {colors.map((col) => (
            <div key={col.name} className="overflow-hidden rounded-2xl border border-line">
              <div className="h-24" style={{ background: col.hex }} />
              <div className="flex flex-col gap-0.5 p-3 text-sm">
                <strong className="text-base">{col.name}</strong>
                <span className="font-mono">{col.hex}</span>
                <span className="text-muted">RGB {col.rgb}</span>
                <span className="text-muted">{col.cmyk}</span>
                <span className="mt-1">{col.use}</span>
              </div>
            </div>
          ))}
        </div>
        <h3 className="mt-8 text-lg font-bold">Text and background pairs</h3>
        <p className="text-muted">Checked for contrast so everyone can read them. Body text needs 4.5 or more; big headings need 3 or more.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {pairs.map((p) => (
            <div key={p.text + p.bg} className="overflow-hidden rounded-2xl border border-line">
              <div className="flex h-24 items-center justify-center text-2xl font-extrabold" style={{ background: p.bg, color: p.text }}>Book today</div>
              <div className="p-3 text-sm">
                <strong>{p.textName} on {p.bgName}</strong>
                <p className={p.ok === "no" ? "font-semibold text-warning" : "text-muted"}>
                  {p.ratio}:1 · {p.ok === "all" ? "Approved for all text" : p.ok === "large" ? "Big headings only" : "Avoid: hard to read"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="type" title="Typography" intro={`Free fonts from Google Fonts. Install ${type.families.join(" and ")} to use them in your own documents.`}>
        <div className="flex flex-col divide-y divide-line">
          {type.hierarchy.map((t) => (
            <div key={t.role} className="grid gap-2 py-4 md:grid-cols-[220px_1fr] md:items-center">
              <div className="text-sm">
                <strong className="text-base">{t.role}</strong>
                <p className="text-muted">{t.family} {t.weight} · {t.size} · line height {t.lineHeight}</p>
              </div>
              <p style={{ fontFamily: `'${t.family}'`, fontWeight: t.weight, textTransform: t.transform, letterSpacing: t.transform ? "0.12em" : undefined, fontSize: t.role === "Headline" ? 40 : t.role === "Subheading" ? 26 : t.role === "Body" ? 17 : 13, lineHeight: Number(t.lineHeight), color: c.ink }}>
                {t.sample}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {type.fallbacks.map((f) => (
            <p key={f.use} className="rounded-xl bg-[#F4F6FA] p-3 text-sm"><strong>{f.use} fallback:</strong> if {f.family} isn&apos;t available, use <span className="font-mono">{f.stack}</span>.</p>
          ))}
        </div>
        <p className="mt-4"><a href={type.google} className="font-semibold text-electric underline underline-offset-4">Get the fonts from Google Fonts</a></p>
      </Section>

      <Section id="media" title="Photos, icons and illustrations">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-bold">Photography</h3>
            <p className="mt-1">{photo.trade}</p>
            {src.photos.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {src.photos.map((ph) => (
                  <figure key={ph.src} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ph.src} alt={ph.alt} className="aspect-[4/3] w-full rounded-xl object-cover" loading="lazy" />
                    {ph.stock && <figcaption className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs font-bold text-white">Sample photo</figcaption>}
                  </figure>
                ))}
              </div>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div><h4 className="font-bold">Framing</h4><ul className="mt-1 list-disc pl-5 text-sm">{photo.framing.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><h4 className="font-bold">Lighting</h4><ul className="mt-1 list-disc pl-5 text-sm">{photo.lighting.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><h4 className="font-bold">Avoid</h4><ul className="mt-1 list-disc pl-5 text-sm">{photo.restrictions.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold">Icon set</h3>
            <p className="mt-1 text-muted">In your Primary color. Every icon is in the download as SVG and PNG.</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {icons.map((id) => (
                <a key={id} href={`${base}/icon-${id}.svg`} title={id} className="flex aspect-square items-center justify-center rounded-xl border border-line hover:border-navy">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${base}/icon-${id}.svg`} alt={`${id} icon`} className="h-10 w-10" loading="lazy" />
                </a>
              ))}
            </div>
            <h3 className="mt-6 text-lg font-bold">Illustration style</h3>
            <div className="mt-2"><List items={ILLUSTRATION_STYLE} /></div>
          </div>
        </div>
      </Section>

      <Section id="templates" title="Ready-to-use templates" intro="Already sized. Download and upload, or send to your printer.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((t) => (
            <figure key={t.id} className="flex flex-col overflow-hidden rounded-2xl border border-line">
              <div className="flex h-48 items-center justify-center bg-[#E9EDF4] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${base}/template-${t.id}.png?small`} alt={t.name} className="max-h-full max-w-full rounded shadow-md" loading="lazy" />
              </div>
              <figcaption className="flex flex-1 flex-col gap-1 border-t border-line p-4 text-sm">
                <strong className="text-base">{t.name}</strong>
                <span className="text-muted">{t.size}</span>
                <span>{t.note}</span>
                <span className="mt-auto flex gap-2 pt-2"><Dl href={`${base}/template-${t.id}.png?download`}>PNG</Dl><Dl href={`${base}/template-${t.id}.svg?download`}>SVG</Dl></span>
              </figcaption>
            </figure>
          ))}
          <figure className="flex flex-col overflow-hidden rounded-2xl border border-line">
            <div className="flex h-48 items-center justify-center overflow-hidden bg-white p-4" dangerouslySetInnerHTML={{ __html: signature }} />
            <figcaption className="flex flex-1 flex-col gap-1 border-t border-line p-4 text-sm">
              <strong className="text-base">Email signature</strong>
              <span>Open it, select everything, copy, and paste into Gmail or Outlook under Settings, Signature.</span>
              <span className="mt-auto pt-2"><Dl href={`${base}/email-signature.html`}>Open signature</Dl></span>
            </figcaption>
          </figure>
        </div>
      </Section>

      <Section id="voice" title="Voice and messaging" intro="How the business sounds, with copy ready for your profiles, flyers and ads.">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <div><h3 className="font-bold">Mission</h3><p className="mt-1 text-lg">{src.voice.mission}</p></div>
            <div><h3 className="font-bold">Elevator pitch</h3><p className="mt-1">{src.voice.elevatorPitch}</p></div>
            <div>
              <h3 className="font-bold">Taglines</h3>
              <ul className="mt-1 flex flex-wrap gap-2">{src.voice.taglines.map((t) => <li key={t} className="rounded-full px-3 py-1 font-semibold" style={{ background: colors[3]!.hex, color: c.ink }}>{t}</li>)}</ul>
            </div>
            <div><h3 className="font-bold">Short bio <span className="font-normal text-muted">(Instagram, Google)</span></h3><p className="mt-1">{src.voice.bioShort}</p></div>
            <div><h3 className="font-bold">Long bio <span className="font-normal text-muted">(Facebook About, Google description)</span></h3><p className="mt-1">{src.voice.bioLong}</p></div>
          </div>
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-bold">Personality</h3>
              <dl className="mt-2 grid gap-2">{src.voice.traits.map((t) => <div key={t.trait} className="rounded-xl bg-[#F4F6FA] p-3"><dt className="font-bold">{t.trait}</dt><dd className="text-sm">{t.meaning}</dd></div>)}</dl>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><h3 className="font-bold text-success">Do</h3><ul className="mt-1 list-disc pl-5 text-sm">{src.voice.dos.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><h3 className="font-bold text-warning">Don&apos;t</h3><ul className="mt-1 list-disc pl-5 text-sm">{src.voice.donts.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
          </div>
        </div>
      </Section>

      <Section id="rules" title="Do's and don'ts">
        <List items={DOS} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DONTS.map((d) => (
            <figure key={d.id} className="overflow-hidden rounded-2xl border border-line">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${base}/dont-${d.id}.png`} alt={`Wrong: ${d.label}`} className="w-full" loading="lazy" />
                <span aria-hidden="true" className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-warning text-lg font-black text-white">✕</span>
              </div>
              <figcaption className="border-t border-line p-3 text-sm font-semibold">{d.label}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section id="faq" title="Questions">
        <div className="flex flex-col divide-y divide-line">
          {brandFaq(src).map((f) => (
            <details key={f.q} className="py-3">
              <summary className="cursor-pointer font-bold">{f.q}</summary>
              <p className="mt-2 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <Section id="contact" title="Owner and contact">
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            ["Business", src.name],
            ["Contact", src.contactName ? `${src.contactName}${src.contactTitle ? `, ${src.contactTitle}` : ""}` : null],
            ["Phone", src.phone],
            ["Email", src.email],
            ["Website", src.website?.replace(/^https?:\/\//, "")],
            ["Area", src.city],
          ].filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-[#F4F6FA] p-3"><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted">Brand kit questions or changes: support@mysitezero.com.</p>
      </Section>
    </div>
  );
}
