import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { dashHref } from "./ui";
import type { Site } from "@/lib/types";
import { PLANS } from "@/lib/plans";
import { unreadMessages } from "@/lib/messages";

export type DashPage = "website" | "leads" | "content" | "domain" | "visibility" | "plan" | "addons" | "messages";

const NAV: { id: DashPage; label: string; path: string; icon: ReactNode }[] = [
  { id: "website", label: "Website", path: "/dashboard", icon: <path d="M3 5h18v14H3zM3 9h18" /> },
  { id: "leads", label: "Leads", path: "/dashboard/leads", icon: <path d="M4 4h16v12H8l-4 4zM8 9h8M8 12h5" /> },
  { id: "content", label: "Content", path: "/dashboard/content", icon: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /> },
  { id: "domain", label: "Domain", path: "/dashboard/domain", icon: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /> },
  { id: "visibility", label: "Visibility", path: "/dashboard/visibility", icon: <path d="M3 3v18h18M7 15l4-4 3 3 5-6" /> },
  { id: "plan", label: "Plan & billing", path: "/dashboard/plan", icon: <path d="M2 5h20v14H2zM2 10h20" /> },
  { id: "addons", label: "Add-ons", path: "/dashboard/addons", icon: <path d="M12 5v14M5 12h14" /> },
  { id: "messages", label: "Messages", path: "/dashboard/messages", icon: <path d="M3 6h18v12H3zM3 6l9 7 9-7" /> },
];

/** Red count beside Messages while SiteZero has sent something the owner hasn't opened. */
async function UnreadCount({ siteId }: { siteId: string }) {
  const n = await unreadMessages(siteId).catch(() => 0);
  if (!n) return null;
  return (
    <span className="ml-auto rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-white">
      {n}
      <span className="sr-only"> unread</span>
    </span>
  );
}

function Unread({ id, siteId }: { id: DashPage; siteId: string }) {
  if (id !== "messages") return null;
  return (
    <Suspense>
      <UnreadCount siteId={siteId} />
    </Suspense>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {children}
    </svg>
  );
}

/**
 * The dashboard frame. Standalone (owner link): our side menu on the left. Inside the SiteZero
 * app: no menu, since the app's own menu already lists these pages.
 */
export function Shell({ site, embedded, active, owner, children }: { site: Site; embedded: boolean; active: DashPage; owner: boolean; children: ReactNode }) {
  const plan = site.plan ? PLANS.find((p) => p.id === site.plan)?.name : undefined;
  return (
    <div className="flex min-h-dvh flex-wrap bg-surface">
      {!embedded && (
        <nav aria-label="Dashboard" className="flex w-full flex-col gap-4 md:gap-5 bg-navy px-4 py-5 text-white md:sticky md:top-0 md:h-dvh md:w-[248px]">
          <Link href="/" className="flex items-center gap-2.5 px-2 font-extrabold text-[19px] tracking-tight" style={{ fontStretch: "112%" }}>
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#2563FF" />
              <path d="M18.5 4 9 18h6l-2 10 10-15h-6.2z" fill="#fff" />
            </svg>
            SiteZero
          </Link>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3">
            <p className="font-bold">{site.business.name}</p>
            <p className="text-[13px] text-[#9DB4E8]">{[site.business.city, plan ?? "Preview"].filter(Boolean).join(" · ")}</p>
          </div>
          <ul className="flex flex-row flex-wrap gap-1 md:flex-col">
            {NAV.map((n) => (
              <li key={n.id}>
                <Link
                  href={dashHref(n.path, false)}
                  aria-current={n.id === active ? "page" : undefined}
                  className={`flex min-h-10 items-center gap-3 rounded-[10px] px-3 text-[15px] ${n.id === active ? "bg-electric font-bold text-white" : "text-[#C9D6F5] hover:bg-white/10 hover:text-white"}`}
                >
                  <Icon>{n.icon}</Icon>
                  {n.label}
                  <Unread id={n.id} siteId={site.id} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-row gap-1 text-[15px] md:mt-auto md:flex-col">
            <Link href="/contact" className="flex min-h-10 items-center rounded-[10px] px-3 text-[#C9D6F5] hover:bg-white/10 hover:text-white">
              Help &amp; chat
            </Link>
            {owner && (
              <form action="/api/auth/signout" method="post">
                <button className="flex min-h-10 items-center md:w-full rounded-[10px] px-3 text-left text-[#C9D6F5] hover:bg-white/10 hover:text-white">Sign out</button>
              </form>
            )}
          </div>
        </nav>
      )}
      <main className={`mx-auto flex w-full min-w-0 max-w-[1180px] flex-1 basis-[560px] flex-col gap-6 px-5 pb-16 md:px-10 ${embedded ? "pt-4" : "pt-8"}`}>
        {embedded && (
          // Inside GoHighLevel the app's own menu is on screen, so our pages become tabs.
          <nav aria-label="Website settings" className="-mx-5 overflow-x-auto border-b border-line px-5 md:-mx-10 md:px-10">
            <ul className="flex gap-1">
              {NAV.map((n) => (
                <li key={n.id}>
                  <Link
                    href={dashHref(n.path, true)}
                    aria-current={n.id === active ? "page" : undefined}
                    className={`flex min-h-11 items-center whitespace-nowrap border-b-[3px] px-3 text-[15px] ${n.id === active ? "border-electric font-bold text-navy" : "border-transparent text-muted hover:text-navy"}`}
                  >
                    {n.label}
                    <span className="ml-2">
                      <Unread id={n.id} siteId={site.id} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {children}
      </main>
    </div>
  );
}

export function PageHeader({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[34px] font-extrabold leading-tight tracking-tight md:text-[40px]" style={{ fontStretch: "112%" }}>
          {title}
        </h1>
        <p className="max-w-2xl text-base text-muted">{intro}</p>
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </header>
  );
}

export function Card({ children, className = "", dark = false, id }: { children: ReactNode; className?: string; dark?: boolean; id?: string }) {
  return (
    <section
      id={id}
      className={`rounded-[20px] border p-6 shadow-[0_1px_2px_rgba(11,27,63,.06),0_8px_24px_rgba(11,27,63,.08)] md:p-8 ${dark ? "border-transparent bg-navy text-white" : "border-line bg-white"} ${className}`}
    >
      {children}
    </section>
  );
}

export { Badge, btn } from "./ui";
