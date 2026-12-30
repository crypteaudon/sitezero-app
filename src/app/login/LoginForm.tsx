"use client";

import { useActionState } from "react";
import { FormTimer } from "../(marketing)/_components/FormTimer";
import { btn } from "../dashboard/_components/ui";
import { requestOwnerSignIn } from "./actions";

const field = "min-h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-base focus:border-electric focus:outline-none";

export function LoginForm() {
  const [state, run, pending] = useActionState(requestOwnerSignIn, null);
  if (state?.ok) {
    return (
      <p role="status" className="mt-6 rounded-xl bg-sky p-4 font-semibold text-navy">
        {state.message}
      </p>
    );
  }
  return (
    <form action={run} className="mt-6 flex flex-col gap-4">
      <FormTimer />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      <label className="flex flex-col gap-1.5 font-bold">
        Email
        <input name="email" type="email" required autoComplete="username" defaultValue={state?.email ?? ""} className={field} />
      </label>
      <label className="flex flex-col gap-1.5 font-bold">
        Password
        <input name="password" type="password" autoComplete="current-password" className={field} />
        <span className="text-sm font-normal text-muted">Haven&apos;t made one, or forgot it? Use the email link below.</span>
      </label>
      {state && !state.ok && (
        <p role="alert" className="text-sm font-semibold text-warning">
          {state.message}
        </p>
      )}
      <button name="mode" value="password" disabled={pending} className={btn.primary}>
        {pending ? "One moment…" : "Sign in"}
      </button>
      <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <button name="mode" value="link" formNoValidate disabled={pending} className={btn.secondary}>
        Email me a sign-in link
      </button>
    </form>
  );
}
