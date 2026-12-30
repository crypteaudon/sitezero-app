"use client";

import { useActionState } from "react";
import { saveDashboardPassword, type ActionState } from "../actions";
import { btn } from "./ui";

const field = "min-h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-base focus:border-electric focus:outline-none";

/** Create or change the dashboard password. Used on Plan & billing. */
export function PasswordForm({ email, has }: { email: string; has: boolean }) {
  const [state, run, pending] = useActionState<ActionState, FormData>(saveDashboardPassword, { status: "idle" });
  const saved = state.status === "saved";
  return (
    <div>
      <h2 className="text-xl font-extrabold">{has || saved ? "Your password" : "Create a password"}</h2>
      <p className="mt-2 text-muted">
        {has || saved
          ? `You can sign in at mysitezero.com/login with ${email} and your password. Change it below any time.`
          : `Optional. Sign in at mysitezero.com/login with ${email} and a password instead of waiting for an email link. The link keeps working either way.`}
      </p>
      <form action={run} className="mt-5 grid gap-4 sm:grid-cols-2">
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <label className="flex flex-col gap-1.5 font-bold">
          {has || saved ? "New password" : "Password"}
          <input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={field} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">
          Type it again
          <input name="confirm" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={field} />
        </label>
        <p className="text-sm text-muted sm:col-span-2">At least 8 characters. A short phrase is easy to remember and hard to guess.</p>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button disabled={pending} className={btn.primary}>
            {pending ? "Saving…" : has || saved ? "Change password" : "Save password"}
          </button>
          {state.message && (
            <p role={state.status === "error" ? "alert" : "status"} className={`text-sm font-semibold ${state.status === "error" ? "text-warning" : "text-success"}`}>
              {state.message}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
