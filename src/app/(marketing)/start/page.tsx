import type { Metadata } from "next";
import { DEMO_SITES } from "@/lib/demo-data";
import { HOW_IT_WORKS } from "@/lib/marketing";
import { SpeedLines } from "../../Wordmark";
import { Heading, HeroStack, Lede, Steps } from "../_components/ui";
import { Generator } from "./Generator";

export const metadata: Metadata = {
  title: "Build your website free | SiteZero",
  description: "Type your business name and SiteZero builds your website from your Google listing in about a minute.",
};

export default function StartPage() {
  const [hvac, plumbing] = DEMO_SITES;
  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-12 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
        <div>
          <SpeedLines className="h-6 w-12 text-electric" />
          <Heading as="h1" className="mt-5">Build your site free.</Heading>
          <Lede className="mt-6">Find your business on Google and we&apos;ll build your website from it in about a minute. No card needed.</Lede>
          <div className="mt-9 rounded-[20px] bg-white p-4 shadow-[0_20px_50px_-24px_rgba(11,27,63,.35)] ring-1 ring-line md:p-6">
            <Generator />
          </div>
        </div>
        <HeroStack
          className="h-[480px]"
          frames={[
            { slug: plumbing.slug, industry: plumbing.industry, pos: "right-0 top-0 w-[82%] rotate-[2deg]", depth: 10, float: "slow" },
            { slug: hvac.slug, industry: hvac.industry, pos: "bottom-0 left-0 w-[82%] -rotate-[2deg]", depth: 20, float: "med" },
          ]}
        />
      </section>
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <Heading>How it works</Heading>
          <div className="mt-12">
            <Steps steps={HOW_IT_WORKS} />
          </div>
        </div>
      </section>
    </>
  );
}
