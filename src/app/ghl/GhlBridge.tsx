"use client";

import { useEffect, useState } from "react";

const PAGES = ["website", "content", "domain", "visibility", "plan"] as const;

/**
 * Runs inside the SiteZero app (GoHighLevel). Asks the app for the signed-in user, hands the
 * encrypted details to our server, then opens the requested dashboard page without our own
 * side menu (the app's menu is already on screen).
 */
export function GhlBridge() {
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    const page = new URLSearchParams(window.location.search).get("page") ?? "website";
    const target = (PAGES as readonly string[]).includes(page) ? page : "website";
    const path = target === "website" ? "/dashboard" : `/dashboard/${target}`;

    if (window.parent === window) {
      const t = window.setTimeout(() => setProblem("Open this page from the SiteZero app."), 0);
      return () => window.clearTimeout(t);
    }

    let done = false;
    const onMessage = async (event: MessageEvent) => {
      const data = event.data as { message?: string; payload?: unknown } | null;
      if (done || data?.message !== "REQUEST_USER_DATA_RESPONSE" || typeof data.payload !== "string") return;
      done = true;
      const res = await fetch("/api/auth/ghl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload: data.payload }),
      }).catch(() => null);
      if (res?.ok) window.location.replace(`${path}?embed=1`);
      else if (res?.status === 404) setProblem("We couldn't find a website for this account yet. Chat with us and we'll connect it.");
      else setProblem("We couldn't sign you in. Reload the page, or chat with us if it keeps happening.");
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ message: "REQUEST_USER_DATA" }, "*");
    const timer = window.setTimeout(() => {
      if (!done) setProblem("The SiteZero app didn't answer. Reload the page to try again.");
    }, 10000);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <p role="status" className="text-lg text-muted">
      {problem ?? "Opening your website settings…"}
    </p>
  );
}
