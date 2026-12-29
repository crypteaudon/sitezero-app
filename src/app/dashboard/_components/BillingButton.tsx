"use client";

import { useState } from "react";
import { openBilling } from "../actions";
import { btn } from "./ui";

/**
 * Opens Stripe's billing portal in a new tab. The link is fetched first (with the dashboard's
 * own sign-in), since inside the SiteZero app a new tab may not share it.
 */
export function BillingButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-5">
      <button
        type="button"
        disabled={busy}
        className={btn.primary}
        onClick={async () => {
          // Open the tab right away (popup blockers allow it on click), then point it at Stripe.
          const tab = window.open("about:blank", "_blank");
          setBusy(true);
          setError(null);
          const res = await openBilling().catch(() => ({ error: "Billing didn't open. Try again in a minute, or chat with us." }));
          setBusy(false);
          if ("url" in res) {
            if (tab) tab.location.href = res.url;
            else window.location.href = res.url;
          } else {
            tab?.close();
            setError(res.error);
          }
        }}
      >
        {busy ? "Opening…" : "Manage billing"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-warning">
          {error}
        </p>
      )}
    </div>
  );
}
