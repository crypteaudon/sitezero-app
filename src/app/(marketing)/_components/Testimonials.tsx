import { TESTIMONIALS } from "@/lib/marketing";
import { Heading } from "./ui";

/** Real customer quotes from lib/marketing.ts. Renders nothing until there are some. */
export function Testimonials() {
  if (TESTIMONIALS.length === 0) return null;
  const [lead, ...rest] = TESTIMONIALS;
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28" aria-labelledby="testimonials-title">
      <Heading id="testimonials-title">From business owners</Heading>
      <div className="mt-12 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <figure className="flex flex-col justify-between rounded-[24px] bg-navy p-8 text-white md:p-12">
          <blockquote className="text-2xl leading-snug font-semibold md:text-3xl">&ldquo;{lead.quote}&rdquo;</blockquote>
          <figcaption className="mt-8">
            <span className="block font-bold">{lead.name}</span>
            <span className="text-white/70">
              {lead.business}, {lead.city}
            </span>
          </figcaption>
        </figure>
        {rest.length > 0 && (
          <div className="grid gap-5">
            {rest.slice(0, 2).map((t) => (
              <figure key={t.name + t.business} className="rounded-[24px] bg-white p-8 ring-1 ring-line">
                <blockquote className="text-lg leading-relaxed">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-5">
                  <span className="block font-bold">{t.name}</span>
                  <span className="text-muted">
                    {t.business}, {t.city}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
