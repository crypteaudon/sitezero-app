"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { AdminActionState } from "../actions";

/** A form for an admin action that reports back in a line under it. */
export function ActionForm({
  action,
  children,
  className = "flex flex-col gap-3",
}: {
  action: (prev: AdminActionState | null, form: FormData) => Promise<AdminActionState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, run] = useActionState(action, null);
  return (
    <form action={run} className={className}>
      {children}
      {state && (
        <p role="status" className={`text-sm font-semibold ${state.ok ? "text-success" : "text-danger"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}

export function Submit({ children, className, busy = "Working…" }: { children: ReactNode; className: string; busy?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? busy : children}
    </button>
  );
}
