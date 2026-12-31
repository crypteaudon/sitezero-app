import type { Metadata } from "next";
import { drawLogo } from "@/lib/logo/draw";
import { SAMPLE_LOGOS } from "@/lib/logo/sample";

export const metadata: Metadata = {
  title: "Sample logos | SiteZero",
  description: "Logos made with the SiteZero logo builder, shown for made-up home-service businesses.",
  robots: { index: false },
};

export default function LogoSamplesPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 md:px-8">
      <h1 className="text-4xl font-extrabold tracking-tight">Sample logos</h1>
      <p className="mt-2 max-w-2xl text-muted">Made with the SiteZero logo builder for made-up businesses, to show the kinds of logos you can get. <a href="/brand-kit-sample" className="font-semibold text-electric underline underline-offset-4">See a sample brand kit</a></p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SAMPLE_LOGOS.map((s) => (
          <li key={s.config.name} className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-6">
            <span className="flex h-40 items-center justify-center" dangerouslySetInnerHTML={{ __html: drawLogo(s.config).svg.replace("<svg ", '<svg style="max-width:100%;height:auto;max-height:150px" ') }} />
            <span className="text-sm text-muted">Sample · {s.trade}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
