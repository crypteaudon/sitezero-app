"use client";

import { useEffect, useState } from "react";

const LOGIN_URL = "https://app.mysitezero.com";

/** Waits for the purchase to finish setting up the account, then shows what to do next. */
export function GoingLive({ slug, name, initialUrl }: { slug: string; name: string; initialUrl: string | null }) {
  const [url, setUrl] = useState<string | null>(initialUrl);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (url) return;
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      if (tries === 40) setSlow(true); // about two minutes
      try {
        const res = await fetch(`/api/sites/${slug}/status`, { cache: "no-store" });
        const data = (await res.json()) as { live: boolean; url: string | null };
        if (data.live) {
          setUrl(data.url);
          clearInterval(timer);
        }
      } catch {
        /* keep waiting */
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [slug, url]);

  if (!url) {
    return (
      <div role="status" aria-live="polite" className="rounded-2xl bg-white p-8 ring-1 ring-line">
        <p className="text-2xl font-extrabold">Payment received. Setting up your account…</p>
        <p className="mt-2 text-lg text-muted">
          {slow
            ? "This is taking longer than usual. You don't need to wait here: we'll email you the moment your site is live."
            : "This usually takes under a minute. Keep this page open."}
        </p>
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-surface" aria-hidden="true">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-electric" />
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="rounded-2xl bg-white p-8 ring-1 ring-line">
      <p className="text-3xl font-extrabold" style={{ fontStretch: "112%" }}>
        {name} is live
      </p>
      <p className="mt-2 text-lg text-muted">Your website is published and your account is ready.</p>
      <a
        href={url}
        target="_blank"
        rel="noopener"
        className="mt-6 inline-flex rounded-full bg-electric px-6 py-3 font-bold text-white hover:brightness-110"
      >
        View your website
      </a>

      <h2 className="mt-10 text-xl font-extrabold">What to do next</h2>
      <ol className="mt-4 space-y-4">
        <li className="flex gap-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-navy font-bold text-white">1</span>
          <span className="text-lg">
            <strong>Check your email</strong> for &ldquo;Your SiteZero account is ready&rdquo; and set your password.
          </span>
        </li>
        <li className="flex gap-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-navy font-bold text-white">2</span>
          <span className="text-lg">
            <strong>Sign in</strong> at{" "}
            <a href={LOGIN_URL} className="font-semibold text-electric underline underline-offset-4">
              app.mysitezero.com
            </a>{" "}
            and open <strong>Website</strong> to add your logo and job photos.
          </span>
        </li>
        <li className="flex gap-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-navy font-bold text-white">3</span>
          <span className="text-lg">
            <strong>Connect your domain</strong> from the Domain tab when you&apos;re ready. We&apos;ll walk you through it.
          </span>
        </li>
      </ol>
    </div>
  );
}
