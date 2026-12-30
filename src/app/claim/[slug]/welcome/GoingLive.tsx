"use client";

import { useEffect, useState } from "react";
import { WelcomePassword } from "./WelcomePassword";

const APP_URL = "https://app.mysitezero.com";
/** Plans that include the SiteZero app's inbox, calendar and review requests. */
const APP_PLANS = ["leads", "ai"];

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-navy font-bold text-white">{n}</span>
      <span className="text-lg">{children}</span>
    </li>
  );
}

/** Waits for the purchase to finish setting up the account, then shows what to do next. */
export function GoingLive({ slug, name, initialUrl, initialPlan, sessionId }: { slug: string; name: string; initialUrl: string | null; initialPlan: string | null; sessionId: string | null }) {
  const [url, setUrl] = useState<string | null>(initialUrl);
  const [plan, setPlan] = useState<string | null>(initialPlan);
  const [slow, setSlow] = useState(false);

  // Record the checkout's discount on the claim (once, outside the page render).
  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/claim/sync-discount`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessionId }) }).catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    if (url) return;
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      if (tries === 40) setSlow(true); // about two minutes
      try {
        const res = await fetch(`/api/sites/${slug}/status`, { cache: "no-store" });
        const data = (await res.json()) as { live: boolean; url: string | null; plan: string | null };
        if (data.live) {
          setUrl(data.url);
          setPlan(data.plan);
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

  const appTools = Boolean(plan && APP_PLANS.includes(plan));
  const dashboard = sessionId ? `/claim/${slug}/dashboard?session_id=${encodeURIComponent(sessionId)}` : "/dashboard";

  return (
    <div role="status" aria-live="polite" className="rounded-2xl bg-white p-8 ring-1 ring-line">
      <p className="text-3xl font-extrabold" style={{ fontStretch: "112%" }}>
        {name} is live
      </p>
      <p className="mt-2 text-lg text-muted">Your website is published. Everything for it lives in your SiteZero dashboard.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={dashboard} className="inline-flex rounded-full bg-electric px-6 py-3 font-bold text-white hover:brightness-110">
          Open your dashboard
        </a>
        <a href={url} target="_blank" rel="noopener" className="inline-flex rounded-full border-2 border-line px-6 py-3 font-bold text-navy hover:border-navy">
          View your website
        </a>
      </div>

      {sessionId && <WelcomePassword slug={slug} sessionId={sessionId} />}

      <h2 className="mt-10 text-xl font-extrabold">What to do next</h2>
      <ol className="mt-4 space-y-4">
        <Step n={1}>
          <strong>Add your logo and job photos</strong> in your dashboard. Real photos of your work make the biggest difference.
        </Step>
        <Step n={2}>
          <strong>Connect your domain</strong> from the Domain tab when you&apos;re ready. We&apos;ll walk you through it.
        </Step>
        {appTools && (
          <Step n={3}>
            <strong>Set up texting and booking.</strong> Check your email for &ldquo;Your SiteZero account is ready&rdquo; and set a password for the messaging app (separate from your dashboard), then get the
            LeadConnector app on your phone so you hear about every call and text. You can also sign in at{" "}
            <a href={APP_URL} className="font-semibold text-electric underline underline-offset-4">
              app.mysitezero.com
            </a>
            .
          </Step>
        )}
      </ol>
      <p className="mt-8 text-muted">We&apos;ve also emailed you a private link to your dashboard, so you can come back any time.</p>
    </div>
  );
}
