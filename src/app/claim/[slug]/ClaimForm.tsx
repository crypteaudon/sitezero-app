"use client";

import { useActionState, useEffect, useState, useSyncExternalStore } from "react";
import { PLANS, type PlanId } from "@/lib/plans";
import { chooseClaimPlan, type ClaimState } from "./actions";
import { EmbeddedPay } from "./EmbeddedPay";

const noSubscribe = () => () => {};
/** A code from a ?code= link, kept in the sz_code cookie by the site. */
function readLinkCode(): string {
  const m = document.cookie.match(/(?:^|;\s*)sz_code=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export function ClaimForm({ slug, token, setupWaived }: { slug: string; token?: string; setupWaived: boolean }) {
  const [plan, setPlan] = useState<PlanId>("leads");
  const [doneForYou, setDoneForYou] = useState(false);
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const linkCode = useSyncExternalStore(noSubscribe, readLinkCode, () => "");
  const [typedCode, setTypedCode] = useState<string | null>(null);
  const code = typedCode ?? linkCode;
  const [state, action, pending] = useActionState<ClaimState, FormData>(chooseClaimPlan, { status: "idle" });
  // Lets the buyer step back from the payment form to change their choices.
  const [shownSecret, setShownSecret] = useState<string | null>(null);
  const chosen = PLANS.find((p) => p.id === plan)!;
  const setupFee = doneForYou && !setupWaived ? chosen.setup : 0;
  const yearly = period === "yearly";

  // Hand off to secure checkout once the claim is saved.
  useEffect(() => {
    if (state.status === "redirect" && state.url) window.location.assign(state.url);
  }, [state]);

  if (state.status === "checkout" && state.clientSecret && shownSecret !== `back:${state.clientSecret}`) {
    return (
      <EmbeddedPay
        key={state.clientSecret}
        clientSecret={state.clientSecret}
        summary={state.summary}
        fallbackUrl={state.url}
        onBack={() => setShownSecret(`back:${state.clientSecret}`)}
      />
    );
  }

  if (state.status === "redirect") {
    return (
      <div role="status" className="rounded-2xl bg-white p-8 ring-1 ring-line">
        <p className="text-2xl font-extrabold">Opening secure checkout…</p>
        <p className="mt-2 text-lg text-muted">
          If nothing happens,{" "}
          <a href={state.url} className="font-semibold text-electric underline underline-offset-4">
            continue to checkout
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      {token && <input type="hidden" name="t" value={token} />}

      <input type="hidden" name="period" value={period} />
      <div className="mb-6 inline-flex rounded-full bg-white p-1 ring-1 ring-line" role="radiogroup" aria-label="Billing">
        {(["monthly", "yearly"] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={period === p}
            onClick={() => setPeriod(p)}
            className={`rounded-full px-5 py-2 font-bold ${period === p ? "bg-navy text-white" : "text-navy"}`}
          >
            {p === "monthly" ? "Monthly" : "Yearly (2 months free)"}
          </button>
        ))}
      </div>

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
                  <span className="text-4xl font-extrabold">${yearly ? (p.monthly * 10).toLocaleString("en-US") : p.monthly}</span>
                  <span className="text-muted"> / {yearly ? "year" : "month"}</span>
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
              <>One-time ${chosen.setup} for the {chosen.name} plan, paid at checkout.</>
            )}
          </span>
        </span>
      </label>

      <label className="mt-6 block rounded-2xl bg-white p-5 ring-1 ring-line">
        <span className="font-bold">Your email</span>
        <span className="block text-muted">You&apos;ll use it to sign in and manage your site. Use the same email at checkout.</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          className="mt-3 w-full max-w-md rounded-xl border-2 border-line px-4 py-3 text-base focus:border-electric focus:outline-none"
        />
      </label>

      <label className="mt-6 block rounded-2xl bg-white p-5 ring-1 ring-line">
        <span className="font-bold">Discount code</span>
        <span className="block text-muted">
          {linkCode && typedCode === null ? "Your code from the link is filled in. It's applied on the payment form." : "Optional. Leave it blank if you don't have one."}
        </span>
        <input type="hidden" name="codeSource" value={typedCode === null ? "link" : "typed"} />
        <input
          type="text"
          name="code"
          value={code}
          onChange={(e) => setTypedCode(e.target.value.toUpperCase())}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          aria-invalid={Boolean(state.codeError)}
          className="mt-3 w-full max-w-xs rounded-xl border-2 border-line px-4 py-3 text-base uppercase tracking-wide focus:border-electric focus:outline-none aria-[invalid=true]:border-warning"
        />
        {state.codeError && <span className="mt-2 block font-semibold text-warning">{state.codeError}</span>}
      </label>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy p-6 text-white">
        <p className="text-lg">
          <strong>{yearly ? `$${(chosen.monthly * 10).toLocaleString("en-US")}/year` : `$${chosen.monthly}/month`}</strong>
          {setupFee > 0 ? <> + ${setupFee} one-time</> : <> · $0 setup</>}
          <span className="block text-sm text-white/70">No contract, cancel online anytime. Your domain is registered in your name and your content is yours. Payment is handled securely by Stripe.</span>
        </p>
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-electric px-6 py-4 text-lg font-bold hover:bg-electric-deep disabled:opacity-60"
        >
          {pending ? "Saving…" : "Continue to checkout"}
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
