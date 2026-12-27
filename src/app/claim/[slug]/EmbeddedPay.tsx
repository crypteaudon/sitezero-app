"use client";

import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

/** Stripe's payment form, shown inside our claim page. */
export function EmbeddedPay({ clientSecret, summary, fallbackUrl, onBack, backLabel = "Change plan" }: {
  clientSecret: string;
  summary?: string;
  fallbackUrl?: string;
  onBack: () => void;
  backLabel?: string;
}) {
  return (
    <section aria-labelledby="pay-heading" className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="pay-heading" className="text-2xl font-extrabold">
          Payment
        </h2>
        <button type="button" onClick={onBack} className="font-semibold text-electric underline underline-offset-4">
          {backLabel}
        </button>
      </div>
      {summary && <p className="mt-1 text-lg text-muted">{summary}</p>}
      <div className="mt-5 overflow-hidden rounded-2xl bg-white p-2 ring-1 ring-line sm:p-4">
        <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      </div>
      <p className="mt-4 text-sm text-muted">
        Payments are processed securely by Stripe. Card details never touch our servers.
        {fallbackUrl && (
          <>
            {" "}
            Form not loading?{" "}
            <a href={fallbackUrl} className="font-semibold text-electric underline underline-offset-4">
              Pay on Stripe instead
            </a>
            .
          </>
        )}
      </p>
    </section>
  );
}
