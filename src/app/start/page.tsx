import type { Metadata } from "next";
import Link from "next/link";
import { DEMO_SITES } from "@/lib/demo-data";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { previewPath } from "@/lib/urls";
import { SpeedLines, Wordmark } from "../Wordmark";
import { Generator } from "./Generator";

export const metadata: Metadata = {
  title: "Build your website free | SiteZero",
  description: "Type your business name and SiteZero builds your website from your Google listing in about a minute.",
};

export default function StartPage() {
  return (
    <div className="min-h-dvh bg-navy font-brand text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <Link href="/" aria-label="SiteZero home">
          <Wordmark inverse />
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-24 pt-10 md:pt-20">
        <div className="flex items-start gap-5">
          <SpeedLines className="mt-5 hidden h-8 w-16 shrink-0 text-volt md:block" />
          <div>
            <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.02] md:text-7xl" style={{ fontStretch: "112%" }}>
              Your website. Already built.
            </h1>
            <p className="mt-5 max-w-xl text-xl leading-relaxed text-white/75">
              Type your business name. We build your site from your Google listing in about a minute, free.
            </p>
          </div>
        </div>

        <div className="mt-10 md:ml-[5.25rem]">
          <Generator />
        </div>

        <section className="mt-24 md:ml-[5.25rem]" aria-labelledby="samples-title">
          <h2 id="samples-title" className="text-xl font-bold">
            See a sample site for your trade
          </h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {DEMO_SITES.map((s) => (
              <li key={s.slug}>
                <Link
                  href={previewPath(s.slug)}
                  className="inline-block rounded-xl px-4 py-2.5 font-semibold ring-1 ring-white/25 hover:bg-white/10"
                >
                  {INDUSTRY_PROFILES[s.industry].label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
