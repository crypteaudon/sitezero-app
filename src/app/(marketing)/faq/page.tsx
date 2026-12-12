import type { Metadata } from "next";
import Link from "next/link";
import { FAQ_BILLING, FAQ_GENERAL } from "@/lib/marketing";
import { FaqList, FinalCta, Heading, Lede } from "../_components/ui";

export const metadata: Metadata = {
  title: "FAQ | SiteZero",
  description: "Answers about SiteZero previews, plans, domains and billing.",
};

export default function FaqPage() {
  const all = [...FAQ_GENERAL, ...FAQ_BILLING];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: all.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <section className="mx-auto max-w-7xl px-5 pb-10 pt-14 md:px-8 md:pt-20">
        <Heading as="h1">Questions and answers</Heading>
        <Lede className="mt-6">
          Can&apos;t find what you need?{" "}
          <Link href="/contact" className="font-bold text-electric underline underline-offset-4">
            Send us a message
          </Link>
          .
        </Lede>
      </section>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:px-8 lg:grid-cols-[1fr_1.6fr]">
        <h2 className="text-3xl font-extrabold">Your website</h2>
        <FaqList items={FAQ_GENERAL} />
      </section>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-24 pt-6 md:px-8 lg:grid-cols-[1fr_1.6fr]">
        <h2 className="text-3xl font-extrabold">Plans and billing</h2>
        <FaqList items={FAQ_BILLING} />
      </section>
      <FinalCta />
    </>
  );
}
