import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiteZero — Your website. Already built.",
  description: "SiteZero builds your business website from your Google listing in about a minute.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
