import { Suspense } from "react";
import { after } from "next/server";
import { listSiteLeads, markSiteLeadsRead, type SiteLead } from "@/lib/site-leads";
import { siteUrl } from "@/lib/urls";
import { loadDashboard } from "../_data";
import { Badge, Card, PageHeader, Shell, btn } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";

export default function LeadsPage(props: PageProps<"/dashboard/leads">) {
  return (
    <Suspense>
      <Leads {...props} />
    </Suspense>
  );
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const sms = (phone: string) => `sms:${phone.replace(/[^\d+]/g, "")}`;

function LeadCard({ lead, locationId, embedded }: { lead: SiteLead; locationId: string | null; embedded: boolean }) {
  return (
    <li className="flex flex-col gap-3 border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-lg font-bold">{lead.name}</p>
          {!lead.readAt && <Badge tone="info">New</Badge>}
        </div>
        <p className="text-sm text-muted">{when(lead.createdAt)}</p>
        <dl className="mt-2 grid gap-1 text-[15px]">
          {lead.service && (
            <div className="flex gap-2">
              <dt className="text-muted">Needs</dt>
              <dd className="font-semibold">{lead.service}</dd>
            </div>
          )}
          {lead.budget && (
            <div className="flex gap-2">
              <dt className="text-muted">Budget</dt>
              <dd>{lead.budget}</dd>
            </div>
          )}
        </dl>
        {lead.message && <p className="mt-2 max-w-2xl whitespace-pre-line text-[15px]">{lead.message}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <a href={tel(lead.phone)} className={`${btn.primary} ${btn.small}`}>
          Call {lead.phone}
        </a>
        <a href={sms(lead.phone)} className={`${btn.secondary} ${btn.small}`}>
          Text
        </a>
        {locationId && lead.ghlContactId && (
          <a
            href={`https://app.mysitezero.com/v2/location/${locationId}/contacts/detail/${lead.ghlContactId}`}
            target={embedded ? "_top" : "_blank"}
            rel="noreferrer"
            className={`${btn.secondary} ${btn.small}`}
          >
            Open in app
          </a>
        )}
      </div>
    </li>
  );
}

async function Leads({ searchParams }: PageProps<"/dashboard/leads">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;
  const leads = await listSiteLeads(site.id);
  // Opening this page marks requests as seen (after the page renders, so "New" still shows once).
  if (leads.some((l) => !l.readAt)) after(() => markSiteLeadsRead(site.id));
  const live = site.status === "active";

  return (
    <Shell site={site} embedded={embedded} active="leads" owner={session.via === "owner"}>
      <PageHeader
        title="Leads"
        intro={`Requests people send through your website's form. Each one is also emailed to you${site.ghlLocationId ? " and added to your contacts in the SiteZero app" : ""}.`}
      />
      <Card>
        {leads.length > 0 ? (
          <ul>
            {leads.map((l) => (
              <LeadCard key={l.id} lead={l} locationId={site.ghlLocationId ?? null} embedded={embedded} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <h2 className="text-xl font-extrabold">No requests yet</h2>
            <p className="max-w-xl text-muted">
              {live
                ? "When someone fills in the form on your website, their request shows up here and in your email right away."
                : "Your website's form starts sending requests once your site is live."}
            </p>
            {live && (
              <a href={siteUrl(site)} target="_blank" rel="noreferrer" className={btn.secondary}>
                See your form
              </a>
            )}
          </div>
        )}
      </Card>
    </Shell>
  );
}
