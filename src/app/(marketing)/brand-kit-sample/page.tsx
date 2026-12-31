import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRAND_KIT_ON } from "@/lib/addons";
import { BrandKitView } from "@/app/dashboard/_components/BrandKitView";
import { SAMPLE_BRAND } from "@/lib/logo/sample";

export const metadata: Metadata = {
  title: "Sample brand kit | SiteZero",
  description: "What a SiteZero brand kit includes, shown for a made-up painting company: logos, colors, fonts, templates, voice and rules.",
  robots: { index: false },
};

export default function BrandKitSamplePage() {
  if (!BRAND_KIT_ON) notFound();
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 md:px-8">
      <BrandKitView src={SAMPLE_BRAND} />
    </div>
  );
}
