import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { Suspense } from "react";
import { ContactForm } from "../_components/ContactForm";
import { Heading, Lede } from "../_components/ui";

export const metadata: Metadata = {
  title: "Contact | SiteZero",
  description: "Send SiteZero a message about your preview, your plan or anything else.",
};

const REASONS = [
  { title: "Questions about SiteZero", body: "How it works, which plan fits, or whether we cover your trade." },
  { title: "Your preview or claim", body: "Something wrong on your preview, or help going live." },
  { title: "Remove a preview", body: "If we built a preview of your business and you'd like it taken down, choose “Remove a preview” and tell us the business name." },
];

async function Form({ searchParams }: { searchParams: PageProps<"/contact">["searchParams"] }) {
  const topic = (await searchParams).topic;
  return <ContactForm defaultTopic={typeof topic === "string" ? topic : "question"} />;
}

export default function ContactPage(props: PageProps<"/contact">) {
  return (
    <section className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 pt-14 md:px-8 md:pt-20 lg:grid-cols-[1fr_1.15fr]">
      <div>
        <Heading as="h1">Get in touch</Heading>
        <Lede className="mt-6">Send us a message here or from the chat button on any page. We&apos;ll reply by email.</Lede>
        <dl className="mt-12 space-y-8">
          {REASONS.map((r, i) => (
            <div key={r.title} className="border-l-4 border-electric pl-5" data-reveal style={{ "--d": `${i * 110}ms` } as React.CSSProperties}>
              <dt className="text-lg font-bold">{r.title}</dt>
              <dd className="mt-1 text-muted">{r.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 text-muted">
          Looking for quick answers? Try the{" "}
          <Link href="/faq" className="font-bold text-electric underline underline-offset-4">
            FAQ
          </Link>
          .
        </p>
      </div>
      <div className="rounded-[24px] bg-white p-6 shadow-[0_20px_50px_-24px_rgba(11,27,63,.35)] ring-1 ring-line md:p-9">
        <Suspense fallback={<ContactForm />}>
          <Form searchParams={props.searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
