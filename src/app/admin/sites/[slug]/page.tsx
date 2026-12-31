import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdmin, getAdminSite, siteTimeline, TASK_LABEL, type TaskKind } from "@/lib/admin";
import { BUSINESS_TYPES } from "@/lib/texting";
import { db } from "@/lib/sites";
import { siteStats } from "@/lib/site-stats";
import { claimUrl, previewUrl, siteUrl } from "@/lib/urls";
import { ENGINE_NAMES, enginesReady, reportsFor } from "@/lib/ai-report";
import { addNote, backToPreview, linkAccount, markItem, retryDomain, runAiReport, setAiSetup, setTexting } from "../../actions";
import { ActionForm, Submit } from "../../_components/ActionForm";
import { AdminShell } from "../../_components/AdminShell";
import { ago, btn, day, field, Panel, PLAN_LABEL, Pill, STATUS_TONE, TEXTING_LABEL, TEXTING_TONE, when } from "../../_components/ui";

// Running an AI visibility report from this page can take a minute or two.
export const maxDuration = 300;

export default function SitePage(props: PageProps<"/admin/sites/[slug]">) {
  return (
    <Suspense>
      <SiteDetail {...props} />
    </Suspense>
  );
}

const TONE_DOT = { system: "bg-line", owner: "bg-electric", team: "bg-navy", money: "bg-success" } as const;

async function SiteDetail({ params }: PageProps<"/admin/sites/[slug]">) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const { slug } = await params;
  const site = await getAdminSite(slug);
  if (!site || site.source === "demo") notFound();

  const [timeline, tasksRes, textingRes, reports] = await Promise.all([
    siteTimeline(site),
    db().from("admin_tasks").select("id,kind,title,created_at").eq("site_id", site.id).eq("status", "open").order("created_at"),
    db().from("texting_registrations").select("*").eq("site_id", site.id).maybeSingle(),
    reportsFor(site.id, 6).catch(() => []),
  ]);
  const engines = enginesReady();
  const report = reports[0];
  const tasks = (tasksRes.data ?? []) as { id: string; kind: TaskKind; title: string; created_at: string }[];
  const reg = textingRes.data as Record<string, string | null> | null;
  const c = site.content;
  const b = site.business;
  const live = site.status === "active";
  const stats = await siteStats(site.id);
  const publicUrl = live ? siteUrl({ slug: site.slug, status: site.status, customDomain: site.customDomain }) : previewUrl(site.slug);

  return (
    <AdminShell admin={admin} active="sites">
      <div className="flex flex-col gap-3">
        <Link href="/admin/sites" className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
          All sites
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">{b.name}</h1>
          <Pill tone={STATUS_TONE[site.status] ?? "plain"}>{c.removedAt ? "Removed" : live ? "Live" : site.status}</Pill>
          {site.plan && <Pill tone="plain">{PLAN_LABEL[site.plan] ?? site.plan}</Pill>}
          {c.texting && <Pill tone={TEXTING_TONE[c.texting.status]}>Texting: {TEXTING_LABEL[c.texting.status]}</Pill>}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={publicUrl} target="_blank" rel="noreferrer" className={btn.secondary}>
            {live ? "View site" : "View preview"}
          </a>
          <a href={`/admin/sites/${site.slug}/dashboard`} target="_blank" rel="noreferrer" className={btn.secondary}>
            Open owner&apos;s dashboard
          </a>
          {site.ghlLocationId && (
            <a href={`https://app.gohighlevel.com/v2/location/${site.ghlLocationId}/dashboard`} target="_blank" rel="noreferrer" className={btn.secondary}>
              Open in GoHighLevel
            </a>
          )}
          {!live && site.claimToken && (
            <a href={claimUrl(site.slug, site.claimToken)} target="_blank" rel="noreferrer" className={btn.secondary}>
              Claim link
            </a>
          )}
        </div>
      </div>

      {tasks.length > 0 && (
        <Panel title="Open to-dos">
          <ul className="flex flex-col divide-y divide-line">
            {tasks.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Pill tone="info">{TASK_LABEL[t.kind] ?? t.kind}</Pill>
                  <p className="mt-1 font-semibold">{t.title}</p>
                  <p className="text-sm text-muted">{ago(t.created_at)}</p>
                </div>
                <form action={markItem}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="source" value="task" />
                  <button className={btn.primary}>Mark done</button>
                </form>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-6">
          {stats && (
            <Panel title={live ? "Last 30 days" : "Preview activity, last 30 days"}>
              <dl className="grid grid-cols-3 gap-4 text-center">
                {[
                  [live ? "Visitors" : "Preview views", stats.visits],
                  ["Call taps", stats.calls],
                  ["Requests", stats.requests],
                ].map(([label, n]) => (
                  <div key={label as string} className="rounded-xl bg-surface p-3">
                    <dt className="text-xs font-semibold text-muted">{label}</dt>
                    <dd className="text-2xl font-extrabold">{n}</dd>
                  </div>
                ))}
              </dl>
              {stats.sources.length > 0 && <p className="mt-3 text-sm text-muted">Top source: {stats.sources[0]!.source}. {stats.phoneShare !== null ? `${stats.phoneShare}% on phones.` : ""}</p>}
            </Panel>
          )}

          <Panel title="Details">
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[15px]">
              <Fact label="Owner email" value={site.ownerEmail ? <a className="text-electric-deep underline" href={`mailto:${site.ownerEmail}`}>{site.ownerEmail}</a> : null} />
              <Fact label="Business phone" value={b.phone ? <a className="text-electric-deep underline" href={`tel:${b.phone}`}>{b.phone}</a> : null} />
              <Fact label="Location" value={b.formattedAddress ?? ([b.city, b.region].filter(Boolean).join(", ") || null)} />
              <Fact label="Trade" value={site.industry} />
              <Fact label="Source" value={site.source === "outbound" ? "Outreach preview" : "Signed up on site"} />
              <Fact label="Domain" value={site.customDomain ? `${site.customDomain}${c.domainConnectedAt ? " (connected)" : " (not connected yet)"}` : null} />
              <Fact label="Add-ons" value={Object.keys(c.addons ?? {}).length ? Object.entries(c.addons ?? {}).map(([k, v]) => `${k.replace("_", " ")} (since ${day(v!.since)})`).join(", ") : null} />
              <Fact label="Logo" value={<Link href={`/admin/sites/${site.slug}/logo`} className="font-semibold text-electric underline underline-offset-4">{c.logoDesign?.final ? "Delivered, open studio" : c.logoDesign?.manual ? "Designer requested, open studio" : "Open logo studio"}</Link>} />
              <Fact label="GoHighLevel" value={site.ghlLocationId} mono />
              <Fact label="Slug" value={site.slug} mono />
              <Fact label="Created" value={day(site.createdAt)} />
              {!live && <Fact label="Preview ends" value={day(site.previewExpiresAt)} />}
              {c.texting?.note && <Fact label="Texting note" value={c.texting.note} />}
            </dl>
          </Panel>

          {c.domainPurchase && (
            <Panel title="Domain purchase">
              <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[15px]">
                <Fact label="Domain" value={c.domainPurchase.domain} />
                <Fact label="Price" value={`$${c.domainPurchase.price}`} />
                <Fact label="Status" value={c.domainPurchase.status} />
                <Fact label="Started" value={when(c.domainPurchase.startedAt)} />
                {c.domainPurchase.orderId && <Fact label="Vercel order" value={c.domainPurchase.orderId} mono />}
                {c.domainPurchase.error && <Fact label="Error" value={<span className="text-danger">{c.domainPurchase.error}</span>} />}
              </dl>
              {c.domainPurchase.status !== "registered" && (
                <ActionForm action={retryDomain} className="mt-4 flex flex-col gap-2">
                  <input type="hidden" name="slug" value={site.slug} />
                  <Submit className={btn.primary} busy="Registering…">
                    Retry registration
                  </Submit>
                  <p className="text-sm text-muted">Checks the Stripe payment first, then buys the domain once.</p>
                </ActionForm>
              )}
            </Panel>
          )}

          {reg && (
            <Panel title="Texting registration details">
              <p className="mb-3 text-sm text-muted">Copy these into Trust Center in their GoHighLevel account. Keep the EIN out of email and chat.</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[15px]">
                <Fact label="Legal name" value={reg.legal_name} />
                <Fact label="Type" value={BUSINESS_TYPES.find((t) => t.value === reg.business_type)?.label ?? reg.business_type} />
                <Fact label="EIN" value={reg.ein} mono />
                <Fact label="Contact" value={[reg.contact_first, reg.contact_last].filter(Boolean).join(" ")} />
                <Fact label="Email" value={reg.contact_email} />
                <Fact label="Mobile" value={reg.contact_phone} />
                <Fact label="Address" value={[reg.street, reg.city, reg.state, reg.zip].filter(Boolean).join(", ")} />
                <Fact label="Sent" value={when(reg.submitted_at)} />
              </dl>
            </Panel>
          )}

          <Panel title="Quick actions">
            <div className="flex flex-col divide-y divide-line">
              <ActionForm action={setTexting} className="flex flex-col gap-2 pb-5">
                <h3 className="font-bold">Texting status</h3>
                <input type="hidden" name="slug" value={site.slug} />
                <select name="status" defaultValue={c.texting?.status ?? "needs_info"} aria-label="Texting status" className={field}>
                  <option value="needs_info">Needs details from owner</option>
                  <option value="in_review">Submitted, waiting for carriers</option>
                  <option value="approved">Approved: texting is on</option>
                  <option value="rejected">Needs changes (owner sees the note)</option>
                </select>
                <input name="note" placeholder="Note for the owner (needed for Needs changes)" aria-label="Note for the owner" className={field} />
                <Submit className={`${btn.primary} self-start`}>Save texting status</Submit>
              </ActionForm>

              {site.plan === "ai" && (
                <ActionForm action={setAiSetup} className="flex flex-col gap-2 py-5">
                  <h3 className="font-bold">Site + AI setup</h3>
                  <p className="text-sm text-muted">Ticks these steps off the owner&apos;s checklist.</p>
                  <input type="hidden" name="slug" value={site.slug} />
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" name="receptionist" defaultChecked={Boolean(c.ai?.receptionistLiveAt)} className="h-4 w-4" /> AI receptionist is answering calls
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" name="report" defaultChecked={Boolean(c.ai?.firstReportAt)} className="h-4 w-4" /> First AI visibility report sent
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="tell" defaultChecked className="h-4 w-4" /> Tell the owner in their inbox when one is newly ticked
                  </label>
                  <Submit className={`${btn.primary} self-start`}>Save AI setup</Submit>
                </ActionForm>
              )}

              {(!live || !site.ghlLocationId) && (
                <ActionForm action={linkAccount} className="flex flex-col gap-2 py-5">
                  <h3 className="font-bold">Link account and go live</h3>
                  <p className="text-sm text-muted">For a &ldquo;New account to link&rdquo; to-do: someone paid but no claim matched.</p>
                  <input type="hidden" name="slug" value={site.slug} />
                  <input name="locationId" placeholder="GoHighLevel account ID" aria-label="GoHighLevel account ID" defaultValue={site.ghlLocationId ?? ""} className={`${field} font-mono`} />
                  <select name="plan" defaultValue="" aria-label="Plan" className={field}>
                    <option value="" disabled>
                      Plan they bought
                    </option>
                    <option value="site">Site</option>
                    <option value="leads">Site + Leads</option>
                    <option value="ai">Site + AI</option>
                  </select>
                  <input name="email" type="email" placeholder="Owner email" aria-label="Owner email" defaultValue={site.ownerEmail ?? ""} className={field} />
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" name="welcome" defaultChecked className="h-4 w-4" /> Send the &ldquo;You&apos;re live&rdquo; email
                  </label>
                  <Submit className={`${btn.primary} self-start`}>Link and go live</Submit>
                </ActionForm>
              )}

              <ActionForm action={addNote} className="flex flex-col gap-2 py-5">
                <h3 className="font-bold">Add a note</h3>
                <input type="hidden" name="slug" value={site.slug} />
                <textarea name="note" rows={3} placeholder="Call notes, promises made, anything the next person should know" aria-label="Note" className={`${field} py-2`} />
                <Submit className={`${btn.secondary} self-start`}>Add note</Submit>
              </ActionForm>

              {live && (
                <ActionForm action={backToPreview} className="flex flex-col gap-2 pt-5">
                  <h3 className="font-bold">Put back to preview</h3>
                  <p className="text-sm text-muted">Takes the site off its domain. Doesn&apos;t cancel billing; do that in GoHighLevel.</p>
                  <input type="hidden" name="slug" value={site.slug} />
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" name="confirm" className="h-4 w-4" /> I&apos;m sure
                  </label>
                  <Submit className={`${btn.danger} self-start`}>Put back to preview</Submit>
                </ActionForm>
              )}
            </div>
          </Panel>
        </div>

        {live && (
          <Panel title="AI visibility report">
            {report ? (
              <div className="flex flex-col gap-3 text-sm">
                <p>
                  <span className="font-bold">{report.kind === "full" ? "Monthly report" : "Teaser"}</span>, {when(report.createdAt)}:{" "}
                  {report.status === "running" ? "still running" : report.summary ? `named in ${report.summary.mentioned} of ${report.summary.total} answers` : "failed"}
                </p>
                {report.summary && (
                  <p className="text-muted">
                    {report.summary.byEngine.map((e) => `${ENGINE_NAMES[e.engine]} ${e.mentioned}/${e.total}`).join(" · ")}
                    {report.summary.competitors.length ? ` · Named instead: ${report.summary.competitors.slice(0, 3).map((c) => c.name).join(", ")}` : ""}
                  </p>
                )}
                <details>
                  <summary className="cursor-pointer font-semibold">Every question</summary>
                  <ol className="mt-2 flex flex-col gap-2">
                    {report.prompts.map((q, i) => (
                      <li key={i}>
                        <p className="font-semibold">{q}</p>
                        <p className="text-muted">
                          {report.answers
                            .filter((a) => a.prompt === i)
                            .map((a) => `${ENGINE_NAMES[a.engine]}: ${!a.ok ? `error (${a.error})` : a.mentioned ? `named${a.position ? ` #${a.position}` : ""}` : "not named"}`)
                            .join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ol>
                </details>
                {reports.length > 1 && (
                  <p className="text-muted">
                    Earlier: {reports.slice(1).map((r) => `${day(r.createdAt)} ${r.summary ? `${r.summary.mentioned}/${r.summary.total}` : r.status}`).join(" · ")}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">No report yet.</p>
            )}
            <ActionForm action={runAiReport} className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
              <input type="hidden" name="slug" value={site.slug} />
              <select name="kind" defaultValue={site.plan === "ai" ? "full" : "teaser"} aria-label="Report type" className={`${field} w-auto`}>
                <option value="full">Full report (5 questions)</option>
                <option value="teaser">Teaser (3 questions)</option>
              </select>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="notify" className="h-4 w-4" /> Tell the owner in their inbox
              </label>
              <Submit className={btn.secondary} busy="Asking the assistants… (up to 2 minutes)">
                Run report now
              </Submit>
              <p className="w-full text-xs text-muted">
                {engines.length ? `Checks ${engines.map((e) => ENGINE_NAMES[e]).join(", ")}.` : "No assistant keys yet: add OPENAI_API_KEY, GEMINI_API_KEY and PERPLEXITY_API_KEY in Vercel."} Monthly reports for Site + AI and one-time teasers for other plans run on their own each day.
              </p>
            </ActionForm>
          </Panel>
        )}

        <Panel title="Timeline">
          <ol className="flex flex-col">
            {timeline.map((e, i) => (
              <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
                <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${TONE_DOT[e.tone]}`} />
                <div className="min-w-0">
                  <p className="font-semibold">{e.label}</p>
                  {e.detail && <p className="whitespace-pre-line break-words text-sm text-muted">{e.detail}</p>}
                  <p className="text-xs text-muted">
                    {when(e.at)}
                    {e.actor && ` · ${e.actor}`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </AdminShell>
  );
}

function Fact({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <>
      <dt className="font-semibold text-muted">{label}</dt>
      <dd className={`min-w-0 break-words ${mono ? "font-mono text-sm" : ""}`}>{value ?? <span className="text-muted">—</span>}</dd>
    </>
  );
}
