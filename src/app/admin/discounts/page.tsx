import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { listCodes, listCodeUses, plansLabel, type DiscountCode } from "@/lib/discounts";
import { PLANS } from "@/lib/plans";
import { createDiscountCode, deleteDiscountCode, editDiscountCode, toggleDiscountCode } from "../actions";
import { ActionForm, Submit } from "../_components/ActionForm";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { btn, day, field, PLAN_LABEL, Panel, Pill, when } from "../_components/ui";

export default function DiscountsPage() {
  return (
    <Suspense>
      <Discounts />
    </Suspense>
  );
}

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const label = "flex flex-col gap-1.5 text-sm font-bold";
const hint = "text-xs font-normal text-muted";

async function Discounts() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const [codes, uses] = await Promise.all([listCodes(), listCodeUses()]);
  const paidUses = uses.filter((u) => u.paidAt);
  const totalOff = paidUses.reduce((sum, u) => sum + u.discount, 0);

  return (
    <AdminShell admin={admin} active="discounts">
      <PageTitle
        title="Discounts"
        intro="Codes live in Stripe. Share a link like mysitezero.com/?code=FB20 and the code is filled in at checkout, or buyers can type it on the claim page."
      />

      {!codes.ok && (
        <Panel title={codes.permission ? "Stripe needs one more permission" : "Couldn't load codes from Stripe"}>
          <p className="text-sm">{codes.error}</p>
          {codes.permission && (
            <p className="mt-2 text-sm text-muted">Codes you create in the Stripe dashboard still work at checkout in the meantime, and their use shows up below.</p>
          )}
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel title="Create a code">
          <ActionForm action={createDiscountCode} className="grid gap-4">
            <CodeFields />
            <Submit className={btn.primary} busy="Creating…">
              Create code
            </Submit>
          </ActionForm>
        </Panel>

        <Panel title={codes.ok ? `Codes (${codes.data.length})` : "Codes"}>
          {!codes.ok ? (
            <p className="text-sm text-muted">Codes show here once Stripe allows it.</p>
          ) : codes.data.length === 0 ? (
            <p className="text-sm text-muted">No codes yet. Create one on the left.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {codes.data.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-bold">{c.code}</span>
                    <Pill tone={c.active ? "live" : "plain"}>{c.active ? "On" : "Off"}</Pill>
                    {c.firstTimeOnly && <Pill tone="plain">New customers</Pill>}
                    {c.plans ? <Pill tone="plain">{plansLabel(c.plans)}</Pill> : c.plansOnly && <Pill tone="plain">Plans only</Pill>}
                  </div>
                  <p className="text-sm">{c.label}</p>
                  <p className="text-xs text-muted">
                    Used {c.timesRedeemed}
                    {c.maxRedemptions ? ` of ${c.maxRedemptions}` : ""} times · {c.expiresAt ? `ends ${day(c.expiresAt)}` : "no end date"} · created {day(c.createdAt)}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <code className="select-all rounded-lg bg-surface px-2 py-1 text-xs">mysitezero.com/?code={c.code}</code>
                    <ActionForm action={toggleDiscountCode} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="code" value={c.code} />
                      <input type="hidden" name="active" value={c.active ? "false" : "true"} />
                      <Submit className={c.active ? btn.secondary : btn.primary} busy="Saving…">
                        {c.active ? "Turn off" : "Turn on"}
                      </Submit>
                    </ActionForm>
                  </div>
                  <div className="flex flex-col gap-2">
                    <details className="group rounded-xl border border-line">
                      <summary className="cursor-pointer list-none px-3 py-2 text-sm font-bold text-electric-deep">Edit {c.code}</summary>
                      <ActionForm action={editDiscountCode} className="grid gap-4 border-t border-line p-3">
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="was" value={c.code} />
                        <CodeFields c={c} />
                        <p className={hint}>
                          Stripe can&apos;t change a code once it&apos;s made, so saving replaces it with a new one. Customers already using it keep their discount, and its {c.timesRedeemed} use{c.timesRedeemed === 1 ? "" : "s"} still count toward the limit.
                        </p>
                        <Submit className={btn.primary} busy="Saving…">
                          Save changes
                        </Submit>
                      </ActionForm>
                    </details>
                    <details className="rounded-xl border border-line">
                      <summary className="cursor-pointer list-none px-3 py-2 text-sm font-bold text-danger">Delete {c.code}</summary>
                      <ActionForm action={deleteDiscountCode} className="flex flex-col gap-3 border-t border-line p-3">
                        <input type="hidden" name="id" value={c.id} />
                        <p className="text-sm">Nobody new can use {c.code} after this, and it can&apos;t be turned back on. Customers already paying with it keep their discount.</p>
                        <label className="flex items-center gap-2 text-sm font-semibold">
                          <input type="checkbox" name="confirm" className="h-4 w-4 accent-[#2563FF]" />
                          Yes, delete {c.code}
                        </label>
                        <Submit className={btn.secondary} busy="Deleting…">
                          Delete code
                        </Submit>
                      </ActionForm>
                    </details>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Used at checkout">
        <p className="mb-4 text-sm text-muted">
          {paidUses.length} paid checkout{paidUses.length === 1 ? "" : "s"} used a code, for {money(totalOff)} off in total.
        </p>
        {uses.length === 0 ? (
          <p className="text-sm text-muted">No checkouts have used a code yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {uses.map((u) => (
              <li key={u.claimId} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 md:flex-row md:items-center md:gap-6">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{u.email}</p>
                  <Link href={`/admin/sites/${u.siteSlug}`} className="text-sm text-electric-deep hover:underline">
                    {u.siteSlug}
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="info">{u.code}</Pill>
                  <Pill tone="plain">
                    {PLAN_LABEL[u.plan] ?? u.plan} · {u.period}
                  </Pill>
                  {u.discount > 0 && <Pill tone="plain">−{money(u.discount)}</Pill>}
                  {u.total != null && <Pill tone="plain">{money(u.total)} charged</Pill>}
                  {u.paidAt ? <Pill tone="live">Paid {when(u.paidAt)}</Pill> : <Pill tone="warn">Not live yet</Pill>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </AdminShell>
  );
}

/** The code form's fields: empty to create a code, filled in to edit one. */
function CodeFields({ c }: { c?: DiscountCode }) {
  return (
    <>
      <label className={label}>
        Code
        <input name="code" required maxLength={40} placeholder="FB20" autoComplete="off" defaultValue={c?.code} className={`${field} uppercase`} />
        <span className={hint}>What buyers type. Letters, numbers, dashes.</span>
      </label>
      <div className="grid grid-cols-[1fr_1.2fr] gap-3">
        <label className={label}>
          Amount
          <input name="value" required inputMode="decimal" placeholder="20" defaultValue={c?.value} className={field} />
        </label>
        <label className={label}>
          Type
          <select name="kind" className={field} defaultValue={c?.kind ?? "percent"}>
            <option value="percent">% off</option>
            <option value="amount">$ off</option>
          </select>
        </label>
      </div>
      <div className="grid grid-cols-[1.4fr_1fr] gap-3">
        <label className={label}>
          How long
          <select name="duration" className={field} defaultValue={c?.duration ?? "once"}>
            <option value="once">First payment only</option>
            <option value="repeating">Some months</option>
            <option value="forever">Every payment</option>
          </select>
        </label>
        <label className={label}>
          Months
          <input name="months" inputMode="numeric" placeholder="3" defaultValue={c?.months ?? undefined} className={field} />
          <span className={hint}>For “Some months”.</span>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          Use limit
          <input name="max" inputMode="numeric" placeholder="No limit" defaultValue={c?.maxRedemptions ?? undefined} className={field} />
        </label>
        <label className={label}>
          Ends on
          <input name="expires" type="date" defaultValue={c?.expiresAt ? easternDay(c.expiresAt) : undefined} className={field} />
        </label>
      </div>
      <fieldset className="grid gap-1.5 text-sm">
        <legend className="mb-1 font-bold">Works on</legend>
        {PLANS.map((pl) => (
          <label key={pl.id} className="flex items-center gap-2">
            <input type="checkbox" name="plans" value={pl.id} defaultChecked={!c?.plans || c.plans.includes(pl.id)} className="h-4 w-4 accent-[#2563FF]" />
            {pl.name}
          </label>
        ))}
        <span className={hint}>Untick plans the code shouldn&apos;t work on. Buyers on other plans are told which plans it&apos;s for.</span>
      </fieldset>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="plansOnly" defaultChecked={c ? c.plansOnly : true} className="mt-0.5 h-4 w-4 accent-[#2563FF]" />
        <span>
          <span className="font-bold">Plans only</span>
          <span className="block text-muted">Doesn&apos;t discount the one-time done-for-you setup fee. Codes for some plans never do.</span>
        </span>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="firstTime" defaultChecked={c?.firstTimeOnly} className="mt-0.5 h-4 w-4 accent-[#2563FF]" />
        <span>
          <span className="font-bold">New customers only</span>
          <span className="block text-muted">Stripe blocks anyone who has paid before.</span>
        </span>
      </label>
    </>
  );
}

/** "2027-01-05" for a date input, in Eastern time (codes end at the end of that day there). */
const easternDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
