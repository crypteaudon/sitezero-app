"use client";

import { useActionState } from "react";
import { requestAdminLink } from "../actions";
import { btn, field } from "../_components/ui";

export function LoginForm() {
  const [state, run, pending] = useActionState(requestAdminLink, null);
  return (
    <form action={run} className="mt-5 flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 font-bold">
        Email
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <button disabled={pending} className={btn.primary}>
        {pending ? "Sending…" : "Email me a link"}
      </button>
      {state && <p role="status" className="text-sm font-semibold text-success">{state.message}</p>}
    </form>
  );
}
