"use client";

import { useEffect, useState, useTransition } from "react";
import { EmbeddedPay } from "@/app/claim/[slug]/EmbeddedPay";
import { buyNewDomain, finishNewDomain, searchNewDomains, type NewDomainOffer } from "../actions";
import { btn } from "./ui";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";
const money = (n: number) => `$${n.toFixed(2)}`;

export interface ContactDefaults {
  email: string;
  phone: string;
  address1: string;
  city: string;
  state: string;
  zip: string;
}

type Purchase = { domain: string; status: "pending" | "registered" | "failed" } | null;

/** Find and buy a new domain at cost, registered in the owner's name. */
export function NewDomain({ defaults, purchase, embedded, business }: { defaults: ContactDefaults; purchase: Purchase; embedded: boolean; business: string }) {
  const [offers, setOffers] = useState<NewDomainOffer[] | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<NewDomainOffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(purchase?.status === "pending" ? "checking" : null);
  const [busy, start] = useTransition();

  const search = (q?: string) =>
    start(async () => {
      setError(null);
      const res = await searchNewDomains(q);
      setOffers(res.offers);
      if (res.error) setError(res.error);
      else if (res.offers.length === 0) setError("None of those are available. Try another name.");
    });

  // Coming back from paying: register the domain.
  useEffect(() => {
    if (purchase?.status !== "pending") return;
    let tries = 0;
    const run = async () => {
      const s = await finishNewDomain();
      if (s === "registered") window.location.replace(window.location.pathname + (embedded ? "?embed=1" : ""));
      else if (s === "failed") setStatus("failed");
      else if (s === "unpaid" && tries++ < 3) setTimeout(run, 3000);
      else {
        setStatus(null);
        search();
      }
    };
    void run();
  }, [purchase?.status, embedded]);

  useEffect(() => {
    if (purchase?.status !== "pending") search();
    // Load suggestions once.
  }, []);

  if (status === "checking") return <p className="text-muted">Finishing your domain purchase…</p>;
  if (status === "failed" || purchase?.status === "failed")
    return (
      <p className="font-semibold text-danger">
        Your payment for {purchase?.domain} went through, but registering it didn&apos;t. We&apos;ve been alerted and will register it or refund you within one business day.
      </p>
    );

  if (secret && picked)
    return <EmbeddedPay clientSecret={secret} summary={`${picked.domain}, 1 year, ${money(picked.price)} (our cost, no markup)`} onBack={() => setSecret(null)} backLabel="Change domain" />;

  if (picked)
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const v = (k: string) => String(f.get(k) ?? "");
          start(async () => {
            setError(null);
            const res = await buyNewDomain({
              domain: picked.domain,
              firstName: v("firstName"),
              lastName: v("lastName"),
              email: v("email"),
              phone: v("phone"),
              address1: v("address1"),
              city: v("city"),
              state: v("state"),
              zip: v("zip"),
              embedded,
            });
            if (res.clientSecret) setSecret(res.clientSecret);
            else setError(res.error ?? "Something went wrong.");
          });
        }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="text-xl font-extrabold break-all">{picked.domain}</p>
          <button type="button" onClick={() => setPicked(null)} className="font-semibold text-electric underline underline-offset-4">
            Pick another
          </button>
        </div>
        <p className="text-muted">
          {money(picked.price)} for the first year, then {money(picked.renewalPrice)} a year. That&apos;s exactly what the registrar charges us.
        </p>
        <p className="text-sm text-muted">
          The domain is registered to <span className="font-semibold text-navy">{business}</span> as the legal owner, with SiteZero as the technical contact so we can handle renewals. Your details are kept private on the public record.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="firstName" required placeholder="First name" autoComplete="given-name" className={field} />
          <input name="lastName" required placeholder="Last name" autoComplete="family-name" className={field} />
          <input name="email" type="email" required placeholder="Email for domain updates" defaultValue={defaults.email} autoComplete="email" className={field} />
          <input name="phone" type="tel" required placeholder="Phone" defaultValue={defaults.phone} autoComplete="tel" className={field} />
          <input name="address1" required placeholder="Street address" defaultValue={defaults.address1} autoComplete="street-address" className={`${field} sm:col-span-2`} />
          <input name="city" required placeholder="City" defaultValue={defaults.city} autoComplete="address-level2" className={field} />
          <div className="grid grid-cols-2 gap-3">
            <input name="state" required placeholder="State" maxLength={2} defaultValue={defaults.state} autoComplete="address-level1" className={field} />
            <input name="zip" required placeholder="ZIP" inputMode="numeric" defaultValue={defaults.zip} autoComplete="postal-code" className={field} />
          </div>
        </div>
        <p className="text-sm text-muted">
          After you pay, we register the domain and connect it to your site. There&apos;s nothing to verify. You can take the domain with you anytime. The domain fee can&apos;t be refunded once it&apos;s registered.
        </p>
        {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
        <div>
          <button type="submit" disabled={busy} className={btn.primary}>
            {busy ? "Starting…" : `Continue to payment (${money(picked.price)})`}
          </button>
        </div>
      </form>
    );

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          search(query);
        }}
      >
        <label htmlFor="domain-search" className="sr-only">
          Search for a domain
        </label>
        <input
          id="domain-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try a name, like classicroofing"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className={`${field} min-w-0 basis-full sm:max-w-md sm:flex-1 sm:basis-auto`}
        />
        <button type="submit" disabled={busy} className={btn.secondary}>
          {busy ? "Searching…" : "Search"}
        </button>
      </form>
      {offers && offers.length > 0 && (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {offers.map((o) => (
            <li key={o.domain} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="font-bold break-all">{o.domain}</span>
              <span className="flex items-center gap-4">
                <span className="text-sm text-muted">{money(o.price)}/yr</span>
                <button type="button" onClick={() => setPicked(o)} className={`${btn.primary} ${btn.small}`}>
                  Choose
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {!offers && busy && <p className="text-muted">Finding available names…</p>}
      {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
      <p className="text-sm text-muted">Charged at cost, with no markup. It renews yearly at the registrar&apos;s price.</p>
    </div>
  );
}
