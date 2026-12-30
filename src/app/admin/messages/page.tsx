import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { INDUSTRY_PROFILES } from "@/lib/industries";
import { audienceLabel, matches, parseAudience, payingCustomers, sentMessages, type Audience } from "@/lib/messages";
import { PLANS } from "@/lib/plans";
import { sendMessageToCustomers } from "../actions";
import { ActionForm, Submit } from "../_components/ActionForm";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { btn, day, field, PLAN_LABEL, Panel, Pill, when } from "../_components/ui";

export default function MessagesPage(props: PageProps<"/admin/messages">) {
  return (
    <Suspense>
      <Messages {...props} />
    </Suspense>
  );
}

const label = "flex flex-col gap-1.5 text-sm font-bold";
const hint = "text-xs font-normal text-muted";
const legend = "mb-2 text-sm font-bold";
const box = "h-4 w-4 accent-[#2563FF]";

function Hidden({ a }: { a: Audience }) {
  return (
    <>
      {a.plans.map((p) => <input key={p} type="hidden" name="plan" value={p} />)}
      {a.trades.map((t) => <input key={t} type="hidden" name="trade" value={t} />)}
      {a.states.map((s) => <input key={s} type="hidden" name="state" value={s} />)}
      {a.city && <input type="hidden" name="city" value={a.city} />}
      {a.minDays && <input type="hidden" name="minDays" value={a.minDays} />}
      {a.maxDays && <input type="hidden" name="maxDays" value={a.maxDays} />}
    </>
  );
}

async function Messages({ searchParams }: PageProps<"/admin/messages">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const sp = await searchParams;
  const audience = parseAudience((k) => {
    const v = sp[k];
    return v === undefined ? [] : Array.isArray(v) ? v : [v];
  });
  const [customers, history] = await Promise.all([payingCustomers(), sentMessages()]);
  const picked = customers.filter((c) => matches(c, audience));

  const tally = <K extends string>(key: (c: (typeof customers)[number]) => K) => {
    const m = new Map<K, number>();
    for (const c of customers) m.set(key(c), (m.get(key(c)) ?? 0) + 1);
    return m;
  };
  const byPlan = tally((c) => c.plan);
  const byTrade = [...tally((c) => c.industry)].sort((a, b) => INDUSTRY_PROFILES[a[0]].label.localeCompare(INDUSTRY_PROFILES[b[0]].label));
  const byState = [...tally((c) => c.state || "—")].filter(([s]) => s !== "—").sort();
  const cities = [...new Set(customers.map((c) => c.city).filter(Boolean))].sort();
  const planName = (p: string) => PLAN_LABEL[p] ?? p;
  const tradeName = (t: keyof typeof INDUSTRY_PROFILES) => INDUSTRY_PROFILES[t].label;

  return (
    <AdminShell admin={admin} active="messages">
      <PageTitle title="Messages" intro="Send a note to paying customers. It shows in their dashboard inbox, with a red dot on Messages until they read it." />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel title="1. Choose who gets it">
          <form method="get" className="grid gap-5">
            <fieldset>
              <legend className={legend}>Plan</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {PLANS.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="plan" value={p.id} defaultChecked={audience.plans.includes(p.id)} className={box} />
                    {p.name} <span className="text-muted">({byPlan.get(p.id) ?? 0})</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className={legend}>Trade</legend>
              {byTrade.length ? (
                <div className="grid grid-cols-2 gap-x-5 gap-y-2">
                  {byTrade.map(([t, n]) => (
                    <label key={t} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="trade" value={t} defaultChecked={audience.trades.includes(t)} className={box} />
                      {tradeName(t)} <span className="text-muted">({n})</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className={hint}>No paying customers yet.</p>
              )}
            </fieldset>

            <fieldset>
              <legend className={legend}>State</legend>
              {byState.length ? (
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {byState.map(([s, n]) => (
                    <label key={s} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="state" value={s} defaultChecked={audience.states.includes(s)} className={box} />
                      {s} <span className="text-muted">({n})</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className={hint}>No states on file yet.</p>
              )}
            </fieldset>

            <label className={label}>
              City
              <input name="city" list="customer-cities" defaultValue={audience.city} placeholder="Any city" className={field} />
              <datalist id="customer-cities">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            </label>

            <fieldset>
              <legend className={legend}>How long they&apos;ve been a customer</legend>
              <div className="grid grid-cols-2 gap-3">
                <label className={label}>
                  <span className={hint}>At least (days)</span>
                  <input name="minDays" type="number" min={1} inputMode="numeric" defaultValue={audience.minDays} placeholder="Any" className={field} />
                </label>
                <label className={label}>
                  <span className={hint}>Fewer than (days)</span>
                  <input name="maxDays" type="number" min={1} inputMode="numeric" defaultValue={audience.maxDays} placeholder="Any" className={field} />
                </label>
              </div>
              <p className={`${hint} mt-2`}>Example: fewer than 30 for new customers, at least 365 for customers of a year or more.</p>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3">
              <button className={btn.secondary}>Show customers</button>
              <Link href="/admin/messages" className="text-sm font-bold text-electric underline-offset-4 hover:underline">
                Clear filters
              </Link>
            </div>
          </form>
        </Panel>

        <div className="grid gap-6">
          <Panel title={`2. Check the list (${picked.length} of ${customers.length})`}>
            {picked.length === 0 ? (
              <p className="text-sm text-muted">No paying customers match these filters.</p>
            ) : (
              <ul className="flex max-h-72 flex-col divide-y divide-line overflow-y-auto">
                {picked.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <Link href={`/admin/sites/${c.slug}`} className="font-bold hover:underline">
                      {c.name}
                    </Link>
                    <span className="flex flex-wrap items-center gap-2 text-muted">
                      <Pill tone="plain">{planName(c.plan)}</Pill>
                      {tradeName(c.industry)} · {[c.city, c.state].filter(Boolean).join(", ")} · since {day(c.since)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="3. Write and send">
            <ActionForm action={sendMessageToCustomers} className="grid gap-4">
              <Hidden a={audience} />
              <label className={label}>
                Title
                <input name="title" required maxLength={120} placeholder="New: online booking on your website" className={field} />
              </label>
              <label className={label}>
                Message
                <textarea name="body" required maxLength={4000} rows={6} placeholder="Leave a blank line between paragraphs." className={`${field} py-2`} />
              </label>
              <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
                <label className={label}>
                  <span>
                    Button link <span className={hint}>(optional)</span>
                  </span>
                  <input name="linkUrl" maxLength={500} placeholder="/dashboard/plan" className={field} />
                  <span className={hint}>A dashboard page or a full https:// address.</span>
                </label>
                <label className={label}>
                  Button words
                  <input name="linkLabel" maxLength={40} placeholder="Turn on booking" className={field} />
                </label>
              </div>
              <label className="flex items-start gap-2 text-sm font-semibold">
                <input type="checkbox" name="confirm" className={`${box} mt-0.5`} />
                Send to the {picked.length} {picked.length === 1 ? "customer" : "customers"} listed above
              </label>
              <p className={hint}>Messages can&apos;t be unsent. The list is checked again when you send, so a customer who cancels in the meantime won&apos;t get it.</p>
              <Submit className={`${btn.primary} justify-self-start`} busy="Sending…">
                Send message
              </Submit>
            </ActionForm>
          </Panel>
        </div>
      </div>

      <Panel title="Sent">
        {history.length === 0 ? (
          <p className="text-sm text-muted">Nothing sent yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {history.map((m) => (
              <li key={m.id} className="py-3">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{m.title}</span>
                    <span className="text-sm text-muted">
                      Read by {m.read} of {m.recipients} · {when(m.sentAt)}
                    </span>
                  </summary>
                  <p className="mt-2 text-xs text-muted">
                    To: {audienceLabel(m.audience, planName, tradeName)} · sent by {m.sentBy}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm">{m.body}</p>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </AdminShell>
  );
}
