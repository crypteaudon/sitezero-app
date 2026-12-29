"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { switchPlan } from "../actions";
import { btn } from "./ui";

/**
 * "Switch to …" on a plan card. Asks once, in place, before changing anything: upgrades charge
 * the difference now, downgrades credit it to the next bill.
 */
export function ChangePlanButton({ plan, name, monthly, currentMonthly, primary }: { plan: string; name: string; monthly: number; currentMonthly: number; primary?: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const router = useRouter();
  const upgrade = monthly > currentMonthly;

  if (result?.ok) {
    return (
      <p role="status" className="mt-6 rounded-xl bg-success/10 p-4 text-sm font-semibold text-success">
        {result.message}
      </p>
    );
  }

  if (!confirming) {
    return (
      <button type="button" className={`${primary ? btn.primary : btn.secondary} mt-6`} onClick={() => setConfirming(true)}>
        {upgrade ? `Upgrade to ${name}` : `Switch to ${name}`}
      </button>
    );
  }

  return (
    <div className="mt-6 rounded-xl border-2 border-line p-4">
      <p className="text-sm">
        {upgrade
          ? `Your plan becomes $${monthly} a month. For the rest of this billing period you pay only the difference, charged now to your card on file. New features switch on right away.`
          : `Your plan becomes $${monthly} a month, starting now. The unused part of your current plan comes off your next bill. Features not in ${name} switch off.`}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={pending}
          className={`${btn.primary} ${btn.small}`}
          onClick={() =>
            start(async () => {
              const res = await switchPlan(plan).catch(() => ({ status: "error" as const, message: "We couldn't change your plan just now. Try again in a minute." }));
              setResult({ ok: res.status === "saved", message: res.message ?? "" });
              if (res.status === "saved") router.refresh();
            })
          }
        >
          {pending ? "Switching…" : upgrade ? `Upgrade to ${name}` : `Switch to ${name}`}
        </button>
        <button type="button" disabled={pending} className={`${btn.secondary} ${btn.small}`} onClick={() => setConfirming(false)}>
          Keep my plan
        </button>
      </div>
      {result && !result.ok && (
        <p role="alert" className="mt-3 text-sm font-semibold text-warning">
          {result.message}
        </p>
      )}
    </div>
  );
}
