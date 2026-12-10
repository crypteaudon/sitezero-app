import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiteZero — Your website. Already built.",
  description: "SiteZero builds your business website from your Google listing in about a minute.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* App Router root layout: applies to every page, so this lint rule (written for pages/) doesn't apply. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
