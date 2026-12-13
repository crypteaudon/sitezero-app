import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { AI_AUDIT_CHECKS, AUDIT_CHECKS } from "@/lib/marketing";
import { Heading, Lede, wide } from "../_components/ui";
import { AuditForm } from "./AuditForm";

export const metadata: Metadata = {
  title: "Free website audit | SiteZero",
  description: "Find out how your business website does on speed, mobile, search basics, reviews and lead capture, and whether AI search like ChatGPT recommends you.",
};

export default function AuditPage() {
  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 md:px-8 md:pt-20 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Heading as="h1">Is your website costing you calls?</Heading>
          <Lede className="mt-6">
            Get a free audit of your current website. We check the things that decide whether a visitor calls you or the next
            company on Google, and whether AI search like ChatGPT recommends you at all.
          </Lede>
        </div>
        <div className="rounded-[24px] bg-white p-6 shadow-[0_20px_50px_-24px_rgba(11,27,63,.35)] ring-1 ring-line md:p-9">
          <AuditForm />
          <p className="mt-4 text-sm text-muted">Free. We&apos;ll only use your email to send the audit and follow up about it.</p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <Heading>What we check</Heading>
          <Heading as="h3" className="mt-12">
            Your website
          </Heading>
          <ul className="mt-6 grid gap-px overflow-hidden bg-line sm:rounded-[24px] sm:grid-cols-2 lg:grid-cols-3">
            {AUDIT_CHECKS.map((c, i) => (
              <li key={c.title} className="bg-white py-7 sm:p-8" data-reveal="fade" style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
                <p className="text-xl font-extrabold sm:text-2xl" style={wide}>
                  {c.title}
                </p>
                <p className="mt-3 text-[17px] leading-relaxed text-muted">{c.body}</p>
              </li>
            ))}
          </ul>

          <Heading as="h3" className="mt-16">
            AI search
          </Heading>
          <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-muted">
            More customers now ask ChatGPT, Google&apos;s AI answers or Perplexity who to hire. These tools lean on your website and your
            Google reviews to decide who to name.
          </p>
          <ul className="mt-6 grid gap-px overflow-hidden bg-line sm:rounded-[24px] md:grid-cols-3">
            {AI_AUDIT_CHECKS.map((c, i) => (
              <li key={c.title} className="bg-white py-7 sm:p-8" data-reveal="fade" style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
                <p className="text-xl font-extrabold sm:text-2xl" style={wide}>
                  {c.title}
                </p>
                <p className="mt-3 text-[17px] leading-relaxed text-muted">{c.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[17px] text-muted">
            Every SiteZero site is built so AI search can read it.{" "}
            <Link href="/pricing" className="font-semibold text-electric underline-offset-4 hover:underline">
              Site + AI
            </Link>{" "}
            adds a monthly report on how AI tools answer for your trade and town.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <div className="grid gap-8 rounded-[24px] bg-navy p-8 text-white md:grid-cols-[1.4fr_1fr] md:p-12" data-reveal="scale">
          <div>
            <h2 className="text-4xl font-extrabold tracking-[-0.03em]" style={wide}>
              Don&apos;t want to wait?
            </h2>
            <p className="mt-4 text-lg text-white/75">See what a new SiteZero site would look like for your business, built from your Google listing in about a minute.</p>
          </div>
          <div className="self-center md:justify-self-end">
            <Link href="/start" className="inline-flex rounded-xl bg-white px-6 py-4 text-lg font-bold text-navy hover:bg-sky">
              See my site rebuilt
            </Link>
          </div>
        </div>
      </section>

    </>
  );
}
