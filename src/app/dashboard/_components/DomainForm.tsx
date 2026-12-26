"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { checkDomain, connectDomain, disconnectDomain, type ActionState } from "../actions";
import type { DomainState } from "@/lib/vercel-domains";
import { Badge, btn } from "./ui";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 focus:border-electric focus:outline-none";

const STATE_TEXT: Record<DomainState, { tone: "live" | "warn" | "info"; label: string; help: string }> = {
  connected: { tone: "live", label: "Connected", help: "Your domain points to your site. Secure https is set up for you." },
  "waiting-dns": { tone: "warn", label: "Waiting for your records", help: "We can't see the records below yet. Changes can take up to a few hours to show." },
  "not-added": { tone: "warn", label: "Not set up", help: "Chat with us and we'll finish connecting it." },
  unknown: { tone: "info", label: "Saved", help: "Add the records below where you bought your domain. We'll finish the connection on our side." },
};

export function DomainForm({ current, records }: { current: string | null; records: readonly { type: string; name: string; value: string }[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(connectDomain, { status: "idle" });
  const [status, setStatus] = useState<DomainState | null>(null);
  const [checking, startCheck] = useTransition();
  const [removing, startRemove] = useTransition();
  const [removed, setRemoved] = useState<ActionState>({ status: "idle" });

  const check = () => startCheck(async () => setStatus(await checkDomain()));
  useEffect(() => {
    if (current) check();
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

  const info = status ? STATE_TEXT[status] : null;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-2xl font-extrabold break-all">{current}</span>
        {info && <Badge tone={info.tone}>{info.label}</Badge>}
      </div>
      <p className="text-muted">{checking && !info ? "Checking your domain…" : info?.help}</p>
      {state.status === "saved" && state.message && <p role="status" className="font-semibold text-success">{state.message}</p>}

      {status !== "connected" && (
        <div>
          <h3 className="font-bold">Add these records where you bought your domain</h3>
          <p className="mt-1 text-sm text-muted">Look for DNS settings at GoDaddy, Namecheap, Google or wherever you registered it. Remove any other A record for @.</p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-line">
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
