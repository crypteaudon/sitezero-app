"use client";

import { useState, useTransition } from "react";
import { EmbeddedPay } from "@/app/claim/[slug]/EmbeddedPay";
import { startAddon } from "../actions";
import { btn } from "./ui";

/** "Add" button that opens Stripe's payment form in place. */
export function AddonBuy({ id, label, summary }: { id: string; label: string; summary: string }) {
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (secret) return <EmbeddedPay clientSecret={secret} summary={summary} onBack={() => setSecret(null)} backLabel="Cancel" />;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await startAddon(id);
            if (r.clientSecret) setSecret(r.clientSecret);
            else setError(r.error ?? "Something went wrong.");
          })
        }
        className={btn.primary}
      >
        {pending ? "Opening checkout…" : label}
      </button>
      {error && <p role="alert" className="text-sm font-semibold text-warning">{error}</p>}
    </div>
  );
}
