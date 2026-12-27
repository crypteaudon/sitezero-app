"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { checkDomain, connectDomain, disconnectDomain, domainGuide, requestDomainHelp, type ActionState } from "../actions";
import type { DnsGuide } from "@/lib/registrars";
import type { DomainState } from "@/lib/vercel-domains";
import { Badge, btn } from "./ui";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";

const STATE_TEXT: Record<DomainState, { tone: "live" | "warn" | "info"; label: string; help: string }> = {
  connected: { tone: "live", label: "Connected", help: "Your domain points to your site. Secure https is set up for you." },
  "waiting-dns": { tone: "warn", label: "Waiting for your records", help: "We can't see the new records yet. Changes usually show within an hour, sometimes a few. We'll email you once it's connected." },
  "not-added": { tone: "warn", label: "Not set up", help: "Chat with us and we'll finish connecting it." },
  unknown: { tone: "info", label: "Saved", help: "Change the two records below where your domain is managed. We'll finish the connection on our side." },
};

export function DomainForm({ current, records, boughtHere = false }: { current: string | null; records: readonly { type: string; name: string; value: string }[]; boughtHere?: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(connectDomain, { status: "idle" });
  const [status, setStatus] = useState<DomainState | null>(null);
  const [checking, startCheck] = useTransition();
  const [removing, startRemove] = useTransition();
  const [removed, setRemoved] = useState<ActionState>({ status: "idle" });
  const [guide, setGuide] = useState<DnsGuide | null>(null);
  const [help, setHelp] = useState<ActionState>({ status: "idle" });
  const [asking, startAsk] = useTransition();

  const check = () => startCheck(async () => setStatus(await checkDomain()));
  useEffect(() => {
    if (!current) return;
    check();
    if (!boughtHere) domainGuide().then(setGuide).catch(() => setGuide(null));
    // Check once whenever the connected domain changes.
  }, [current]);

  if (!current) {
    return (
      <form action={action} className="flex flex-col gap-3">
        <label htmlFor="domain" className="font-bold">Your domain</label>
        <div className="flex flex-wrap gap-3">
          <input id="domain" name="domain" placeholder="yourbusiness.com" autoComplete="off" autoCapitalize="none" spellCheck={false} required className={`${field} min-w-0 basis-full sm:max-w-md sm:flex-1 sm:basis-auto`} />
          <button type="submit" disabled={pending} className={btn.primary}>
            {pending ? "Connecting…" : "Connect domain"}
          </button>
        </div>
        <p role="status" aria-live="polite" className={`text-sm ${state.status === "error" ? "font-semibold text-danger" : "text-muted"}`}>
          {(state.status === "error" ? state.message : removed.status === "saved" ? removed.message : undefined) ?? "Enter a domain you already own, without www."}
        </p>
      </form>
    );
  }

  const info = status
    ? boughtHere && status !== "connected"
      ? { tone: "info" as const, label: "Setting up", help: "You bought this domain through us, so there's nothing to change. It usually starts working within an hour; we'll email you if anything needs you." }
      : STATE_TEXT[status]
    : null;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-2xl font-extrabold break-all">{current}</span>
        {info && <Badge tone={info.tone}>{info.label}</Badge>}
      </div>
      <p className="text-muted">{checking && !info ? "Checking your domain…" : info?.help}</p>
      {state.status === "saved" && state.message && <p role="status" className="font-semibold text-success">{state.message}</p>}

      {status !== "connected" && !boughtHere && (
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-bold">{guide && guide.host !== "other" ? `Your domain is managed at ${guide.name}` : "Change two records where your domain is managed"}</h3>
            {guide ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5">
                {guide.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ) : (
              <p className="mt-1 text-sm text-muted">Finding where your domain is managed…</p>
            )}
            {guide?.url && (
              <a href={guide.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-semibold text-electric underline underline-offset-2">
                Open {guide.name}
              </a>
            )}
            {guide?.note && <p className="mt-3 text-sm text-muted">{guide.note}</p>}
          </div>

          <div>
            <p className="text-sm font-semibold">The two records</p>
            <div className="mt-2 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[420px] text-left">
                <thead className="bg-surface text-sm text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-semibold">Type</th>
                    <th scope="col" className="px-4 py-2.5 font-semibold">Name</th>
                    <th scope="col" className="px-4 py-2.5 font-semibold">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.type} className="border-t border-line">
                      <td className="px-4 py-3 font-bold">{r.type}</td>
                      <td className="px-4 py-3 font-mono">{r.name}</td>
                      <td className="px-4 py-3 font-mono break-all">{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <ul className="space-y-2 rounded-xl bg-surface p-4 text-sm">
            <li>
              <span className="font-semibold">Your email keeps working.</span> Only change these two records. Leave MX, TXT and any other records as they are.
            </li>
            <li>
              <span className="font-semibold">Keep your domain where it is.</span> If you have a website plan somewhere else, cancel it only after your new site shows on your domain. We&apos;ll email you when it does.
            </li>
            <li>
              <span className="font-semibold">Changed your nameservers to a web host?</span> Then make these changes at that host instead.
            </li>
          </ul>

          <div className="rounded-xl border border-line p-4">
            <p className="font-bold">Rather have us do it?</p>
            <p className="mt-1 text-sm text-muted">
              We&apos;ll connect it with you, by delegate access at your domain company or a 10-minute call. We never need your password.
            </p>
            {help.status === "idle" ? (
              <button type="button" disabled={asking} onClick={() => startAsk(async () => setHelp(await requestDomainHelp()))} className={`${btn.secondary} mt-3`}>
                {asking ? "Sending…" : "Connect it for me"}
              </button>
            ) : (
              <p role="status" className={`mt-3 text-sm font-semibold ${help.status === "error" ? "text-danger" : "text-success"}`}>
                {help.message}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {status !== "connected" && (
          <button type="button" onClick={check} disabled={checking} className={btn.primary}>
            {checking ? "Checking…" : "Check again"}
          </button>
        )}
        <button
          type="button"
          disabled={removing}
          onClick={() => startRemove(async () => setRemoved(await disconnectDomain()))}
          className={btn.secondary}
        >
          {removing ? "Disconnecting…" : "Use a different domain"}
        </button>
      </div>
    </div>
  );
}
