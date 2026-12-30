"use client";

import { useActionState, useState } from "react";
import { saveWelcomePassword, type WelcomePasswordState } from "../actions";

const field = "min-h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-base focus:border-electric focus:outline-none";

/** Optional "Create a password" box on the welcome page. Skipping leaves a step on the dashboard checklist. */
export function WelcomePassword({ slug, sessionId }: { slug: string; sessionId: string }) {
  const [state, run, pending] = useActionState<WelcomePasswordState, FormData>(saveWelcomePassword, { status: "idle" });
  const [skipped, setSkipped] = useState(false);

  if (state.status === "saved")
    return (
      <p role="status" className="mt-8 rounded-xl bg-success/10 p-4 font-semibold text-success">
        {state.message}
      </p>
    );
  if (skipped)
    return (
      <p className="mt-8 rounded-xl bg-surface p-4 text-muted">
        No problem. We&apos;ll email you a sign-in link whenever you need one, and you can create a password later from your dashboard.
      </p>
    );

  return (
    <section className="mt-8 rounded-2xl border-2 border-line p-6">
      <h2 className="text-xl font-extrabold">Create a password for your dashboard</h2>
      <p className="mt-1 text-muted">Optional. It lets you sign in at mysitezero.com/login any time. You can also sign in with an emailed link.</p>
      <form action={run} className="mt-5 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="sessionId" value={sessionId} />
        <label className="flex flex-col gap-1.5 font-bold">
          Password
          <input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={field} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">
          Type it again
          <input name="confirm" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={field} />
        </label>
        <p className="text-sm text-muted sm:col-span-2">At least 8 characters. A short phrase is easy to remember and hard to guess.</p>
        {state.status === "error" && (
          <p role="alert" className="text-sm font-semibold text-warning sm:col-span-2">
            {state.message}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button disabled={pending} className="inline-flex min-h-11 items-center rounded-full bg-navy px-6 font-bold text-white hover:brightness-125 disabled:opacity-60">
            {pending ? "Saving…" : "Save password"}
          </button>
          <button type="button" onClick={() => setSkipped(true)} className="font-semibold text-muted underline underline-offset-4 hover:text-navy">
            Skip, I&apos;ll use email links
          </button>
        </div>
      </form>
    </section>
  );
}
