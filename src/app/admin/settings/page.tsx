import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ADMIN_EMAILS, getAdmin, integrationStatus } from "@/lib/admin";
import { TEAM_INBOX } from "@/lib/email";
import { AdminShell, PageTitle } from "../_components/AdminShell";
import { Panel, Pill } from "../_components/ui";

export default function SettingsPage() {
  return (
    <Suspense>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const integrations = integrationStatus();

  return (
    <AdminShell admin={admin} active="settings">
      <PageTitle title="Settings" intro="Read-only for now. Keys and team changes are made in Vercel." />

      <Panel title="Connected services">
        <ul className="flex flex-col divide-y divide-line">
          {integrations.map((i) => (
            <li key={i.name} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="font-bold">{i.name}</p>
                <p className="text-sm text-muted">{i.detail}</p>
              </div>
              <div className="flex items-center gap-3">
                <Pill tone={i.ok ? "live" : "danger"}>{i.ok ? "Connected" : "Missing key"}</Pill>
                <a href={i.href} target="_blank" rel="noreferrer" className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">
                  Open
                </a>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Team access">
          <p className="mb-3 text-sm text-muted">These addresses can request a sign-in link. Change the list with the ADMIN_EMAILS setting in Vercel.</p>
          <ul className="flex flex-col gap-2">
            {ADMIN_EMAILS.map((e) => (
              <li key={e} className="flex items-center gap-2">
                <span className="font-semibold">{e}</span>
                {e === admin && <Pill tone="info">You</Pill>}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Notifications">
          <p className="text-sm text-muted">Team notices go to the to-do list and to this inbox (TEAM_EMAIL setting):</p>
          <p className="mt-2 font-semibold">{TEAM_INBOX}</p>
        </Panel>
      </div>
    </AdminShell>
  );
}
