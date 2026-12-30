"use client";

import { useActionState } from "react";
import { FormTimer } from "../(marketing)/_components/FormTimer";
import { btn } from "../dashboard/_components/ui";
import { requestOwnerLink } from "./actions";

const field = "min-h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-base focus:border-electric focus:outline-none";

export function LoginForm() {
  const [state, run, pending] = useActionState(requestOwnerLink, null);
  if (state?.ok) {
    return (
      <p role="status" className="mt-6 rounded-xl bg-sky p-4 font-semibold text-navy">
        {state.message}
      </p>
    );
  }
  return (
    <form action={run} className="mt-6 flex flex-col gap-3">
      <FormTimer />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      <label className="flex flex-col gap-1.5 font-bold">
        Email
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <button disabled={pending} className={btn.primary}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
      {state && !state.ok && (
        <p role="alert" className="text-sm font-semibold text-warning">
          {state.message}
        </p>
      )}
    </form>
  );
}
