import Link from "next/link";
import type { ReactNode } from "react";
import { openTaskCount } from "@/lib/admin";
import { adminSignOut } from "../actions";
import { MobileNav, SearchBox } from "./ShellClient";

export type AdminPage = "overview" | "todo" | "sites" | "claims" | "messages" | "leads" | "outreach" | "discounts" | "templates" | "activity" | "settings" | "search";

type Href = "/admin" | "/admin/todo" | "/admin/sites" | "/admin/claims" | "/admin/messages" | "/admin/leads" | "/admin/outreach" | "/admin/discounts" | "/admin/templates" | "/admin/activity" | "/admin/settings";

const GROUPS: { label?: string; items: { id: AdminPage; href: Href; label: string; icon: ReactNode }[] }[] = [
  {
    items: [
      { id: "overview", href: "/admin", label: "Overview", icon: <Icon d="M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10" /> },
      { id: "todo", href: "/admin/todo", label: "To-do", icon: <Icon d="M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9" /> },
    ],
  },
  {
    label: "Customers",
    items: [
      { id: "sites", href: "/admin/sites", label: "Sites", icon: <Icon d="M3 5h18v14H3zM3 9h18M7 7h.01" /> },
      { id: "claims", href: "/admin/claims", label: "Checkouts", icon: <Icon d="M3 7h18l-2 11H5L3 7zM8 7V5a4 4 0 018 0v2" /> },
      { id: "messages", href: "/admin/messages", label: "Messages", icon: <Icon d="M4 4h16v12H8l-4 4zM8 9h8M8 12h5" /> },
    ],
  },
  {
    label: "Growth",
    items: [
      { id: "leads", href: "/admin/leads", label: "Leads", icon: <Icon d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0" /> },
      { id: "outreach", href: "/admin/outreach", label: "Outreach", icon: <Icon d="M3 6l9 7 9-7M3 6h18v12H3z" /> },
      { id: "discounts", href: "/admin/discounts", label: "Discounts", icon: <Icon d="M20 12l-8 8-9-9V3h8l9 9zM7.5 7.5h.01" /> },
      { id: "templates", href: "/admin/templates", label: "Templates", icon: <Icon d="M3 4h18v6H3zM3 14h8v6H3zM15 14h6v6h-6z" /> },
    ],
  },
  {
    label: "System",
    items: [
      { id: "activity", href: "/admin/activity", label: "Activity", icon: <Icon d="M3 12h4l3-8 4 16 3-8h4" /> },
      { id: "settings", href: "/admin/settings", label: "Settings", icon: <Icon d="M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14 3h-4l-.5 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1c.6.5 1.3.9 2 1.2L10 21h4l.5-2.6c.7-.3 1.4-.7 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" /> },
    ],
  },
];

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function Nav({ active, open }: { active: AdminPage; open: number }) {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-6">
      {GROUPS.map((g, i) => (
        <div key={i} className="flex flex-col gap-1">
          {g.label && <p className="px-3 pb-1 text-xs font-bold text-white/45">{g.label}</p>}
          {g.items.map((item) => {
            const on = item.id === active;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-[15px] font-semibold ${on ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white"}`}
              >
                <span className={on ? "text-volt" : ""}>{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {item.id === "todo" && open > 0 && <span className="rounded-full bg-electric px-2 py-0.5 text-xs font-bold text-white">{open}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2 px-3 text-lg font-extrabold tracking-tight text-white">
      <svg aria-hidden="true" viewBox="0 0 16 28" className="h-6 w-auto">
        <path d="M10 0 L1 16 H7 L5 28 L15 10 H9 L12 0 Z" fill="#5B8CFF" />
      </svg>
      SiteZero <span className="font-semibold text-volt">admin</span>
    </Link>
  );
}

export async function AdminShell({ admin, active, children, query }: { admin: string; active: AdminPage; children: ReactNode; query?: string }) {
  const open = await openTaskCount();
  const footer = (
    <form action={adminSignOut} className="flex flex-col gap-1 border-t border-white/10 px-3 pt-4 text-sm">
      <span className="truncate text-white/60">{admin}</span>
      <button className="self-start font-bold text-white/80 underline-offset-4 hover:text-white hover:underline">Sign out</button>
    </form>
  );
  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-8 overflow-y-auto bg-navy px-3 py-5 lg:flex">
        <Brand />
        <div className="flex-1">
          <Nav active={active} open={open} />
        </div>
        {footer}
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-8">
          <MobileNav>
            <div className="flex h-full flex-col gap-8">
              <Brand />
              <div className="flex-1">
                <Nav active={active} open={open} />
              </div>
              {footer}
            </div>
          </MobileNav>
          <SearchBox defaultValue={query} />
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}

export function PageTitle({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        {intro && <p className="mt-1 text-muted">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
