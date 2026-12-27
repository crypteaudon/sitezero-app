import type { Metadata } from "next";
import type { ReactNode } from "react";
import { brand } from "../brand-font";

export const metadata: Metadata = {
  title: "Admin | SiteZero",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className={`${brand.variable} min-h-dvh bg-surface font-brand text-navy`}>{children}</div>;
}
