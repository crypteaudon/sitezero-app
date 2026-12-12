import type { ReactNode } from "react";
import { wide } from "./ui";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-14 md:px-8 md:pt-20">
      <h1 className="text-5xl font-extrabold leading-[1.02] tracking-[-0.03em] md:text-6xl" style={wide}>
        {title}
      </h1>
      <p className="mt-4 text-muted">Last updated {updated}</p>
      <div className="legal mt-12 space-y-5 text-[17px] leading-relaxed text-navy/90 [&_a]:font-semibold [&_a]:text-electric [&_a]:underline [&_h2]:mt-12 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-navy [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}
