"use client";

import { useEffect } from "react";

/**
 * Counts visits and the clicks that matter to the owner (call, text, email, directions, quote,
 * booking) for their dashboard. No cookies, no third parties; nothing runs inside the dashboard's
 * preview frame or for automated browsers.
 */
export function SiteTracker({ slug, bookingUrl, mapsUrl }: { slug: string; bookingUrl?: string; mapsUrl?: string }) {
  useEffect(() => {
    if (window.self !== window.top || navigator.webdriver) return;
    const send = (k: string) => {
      const body = JSON.stringify({ s: slug, k, p: location.pathname, r: document.referrer });
      if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "text/plain" }))) {
        fetch("/api/t", { method: "POST", body, keepalive: true }).catch(() => undefined);
      }
    };
    send("visit");
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      const href = a?.getAttribute("href") ?? "";
      if (!href) return;
      if (href.startsWith("tel:")) send("call");
      else if (href.startsWith("sms:")) send("text");
      else if (href.startsWith("mailto:")) send("email");
      else if ((mapsUrl && href === mapsUrl) || /google\.[a-z.]+\/maps|maps\.apple\.com|maps\.app\.goo\.gl/.test(href)) send("directions");
      else if (bookingUrl && href === bookingUrl) send("booking");
      else if (href.endsWith("#request")) send("quote");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [slug, bookingUrl, mapsUrl]);
  return null;
}
