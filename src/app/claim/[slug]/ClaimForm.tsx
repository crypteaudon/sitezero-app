"use client";

import { useActionState, useState } from "react";
import { PLANS, type PlanId } from "@/lib/plans";
import { chooseClaimPlan, type ClaimState } from "./actions";

export function ClaimForm({ slug, token, setupWaived }: { slug: string; token?: string; setupWaived: boolean }) {
  const [plan, setPlan] = useState<PlanId>("leads");
  const [doneForYou, setDoneForYou] = useState(false);
  const [state, action, pending] = useActionState<ClaimState, FormData>(chooseClaimPlan, { status: "idle" });
  const chosen = PLANS.find((p) => p.id === plan)!;
  const setupFee = doneForYou && !setupWaived ? chosen.setup : 0;

  if (state.status === "saved") {
    return (
      <div role="status" className="rounded-2xl bg-white p-8 ring-1 ring-line">
        <p className="text-2xl font-extrabold">You&apos;re almost live</p>
        <p className="mt-2 text-lg text-muted">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      {token && <input type="hidden" name="t" value={token} />}

      <fieldset>
        <legend className="sr-only">Choose a plan</legend>
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const active = p.id === plan;
            return (
              <label
                key={p.id}
                className={`relative flex cursor-pointer flex-col rounded-2xl bg-white p-6 ring-2 transition-shadow ${
                  active ? "ring-electric" : "ring-line hover:ring-electric/50"
                }`}
              >
                <input
                  type="radio"
                  name="plan"
                  value={p.id}
                  checked={active}
                  onChange={() => setPlan(p.id)}
                  className="sr-only"
                />
                {p.popular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-electric px-3 py-0.5 text-sm font-bold text-white">
                    Most popular
                  </span>
                )}
                <span className="text-xl font-extrabold">{p.name}</span>
                <span className="mt-2">
                  <span className="text-4xl font-extrabold">${p.monthly}</span>
                  <span className="text-muted"> / month</span>
                </span>
                <ul className="mt-5 space-y-2 text-[15px]">
                  {p.includes.map((i) => (
                    <li key={i} className="flex gap-2">
                      <span aria-hidden="true" className="text-electric">✓</span>
                      {i}
                    </li>
                  ))}
                </ul>
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl bg-white p-5 ring-1 ring-line">
        <input
          type="checkbox"
          name="doneForYou"
          checked={doneForYou}
          onChange={(e) => setDoneForYou(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[#2563FF]"
        />
        <span>
          <span className="font-bold">Have us customize it for you</span>
          <span className="block text-muted">
            We add your photos, services and service areas and make edits before launch.{" "}
            {setupWaived ? (
              <strong className="text-success">Setup fee waived: your site is already built.</strong>
            ) : (
              <>One-time ${chosen.setup} for the {chosen.name} plan.</>
            )}
          </span>
        </span>
      </label>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy p-6 text-white">
        <p className="text-lg">
          <strong>${chosen.monthly}/month</strong>
          {setupFee > 0 ? <> + ${setupFee} one-time</> : <> · $0 setup</>}
          <span className="block text-sm text-white/70">No contract, cancel online anytime. Your domain is registered in your name and your content is yours. Pay yearly and get 2 months free.</span>
        </p>
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-electric px-6 py-4 text-lg font-bold hover:bg-electric-deep disabled:opacity-60"
        >
          {pending ? "Saving…" : "Claim my site"}
        </button>
      </div>
      {state.status === "error" && (
        <p role="alert" className="mt-4 font-semibold text-warning">
          {state.message}
        </p>
      )}
    </form>
  );
}
