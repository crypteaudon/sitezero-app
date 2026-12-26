import type { Metadata } from "next";
import { brand } from "../brand-font";
import { GhlBridge } from "./GhlBridge";

export const metadata: Metadata = { title: "SiteZero", robots: { index: false, follow: false } };

/** Entry point for our pages inside the SiteZero app: /ghl?page=content and so on. */
export default function GhlPage() {
  return (
    <main className={`${brand.variable} grid min-h-dvh place-items-center bg-surface px-6 font-brand text-navy`}>
      <GhlBridge />
    </main>
  );
}
