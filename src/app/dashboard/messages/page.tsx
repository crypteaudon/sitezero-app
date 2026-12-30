import { Suspense } from "react";
import Link from "next/link";
import { after } from "next/server";
import { inbox, markMessagesRead, type InboxMessage } from "@/lib/messages";
import { dashHref, loadDashboard } from "../_data";
import { Badge, Card, PageHeader, Shell, btn } from "../_components/Shell";
import { SignIn } from "../_components/SignIn";

export default function MessagesPage(props: PageProps<"/dashboard/messages">) {
  return (
    <Suspense>
      <Messages {...props} />
    </Suspense>
  );
}

const when = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" });

function Message({ m, embedded }: { m: InboxMessage; embedded: boolean }) {
  const internal = m.linkUrl?.startsWith("/dashboard");
  return (
    <li className="flex flex-col gap-3 border-t border-line py-6 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold">{m.title}</h2>
        {!m.readAt && <Badge tone="info">New</Badge>}
      </div>
      <p className="text-sm text-muted">From SiteZero · {when(m.sentAt)}</p>
      <div className="flex max-w-2xl flex-col gap-3 text-[15px] leading-relaxed">
        {m.body.split(/\n\s*\n/).map((para, i) => (
          <p key={i} className="whitespace-pre-line">
            {para}
          </p>
        ))}
      </div>
      {m.linkUrl && m.linkLabel && (
        <div>
          {internal ? (
            <Link href={dashHref(m.linkUrl, embedded)} className={btn.secondary}>
              {m.linkLabel}
            </Link>
          ) : (
            <a href={m.linkUrl} target="_blank" rel="noopener" className={btn.secondary}>
              {m.linkLabel}
            </a>
          )}
        </div>
      )}
    </li>
  );
}

async function Messages({ searchParams }: PageProps<"/dashboard/messages">) {
  const dash = await loadDashboard(searchParams);
  if (!dash) return <SignIn />;
  const { site, embedded, session } = dash;
  const messages = await inbox(site.id);
  // Opening the page counts as reading them. The "New" tags stay for this visit.
  if (messages.some((m) => !m.readAt)) after(() => markMessagesRead(site.id));

  return (
    <Shell site={site} embedded={embedded} active="messages" owner={session.via === "owner"}>
      <PageHeader title="Messages" intro="News and tips from the SiteZero team about your website and plan." />
      <Card>
        {messages.length === 0 ? (
          <p className="text-muted">No messages yet. When we have news about your website or plan, you&apos;ll find it here.</p>
        ) : (
          <ul className="flex flex-col">
            {messages.map((m) => (
              <Message key={m.id} m={m} embedded={embedded} />
            ))}
          </ul>
        )}
      </Card>
    </Shell>
  );
}
