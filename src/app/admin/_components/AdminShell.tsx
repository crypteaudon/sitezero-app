import Link from "next/link";
import type { ReactNode } from "react";
import { openTaskCount } from "@/lib/admin";
import { adminSignOut } from "../actions";

type Tab = "todo" | "sites" | "activity";

export async function AdminShell({ admin, active, children }: { admin: string; active: Tab; children: ReactNode }) {
  const open = await openTaskCount();
  const tab = (id: Tab, href: "/admin" | "/admin/sites" | "/admin/activity", label: ReactNode) => (
    <Link
      href={href}
      aria-current={active === id ? "page" : undefined}
      className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold ${active === id ? "bg-white text-navy" : "text-white/80 hover:text-white"}`}
    >
      {label}
    </Link>
  );
  return (
    <>
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/admin" className="mr-2 text-lg font-extrabold tracking-tight">
            SiteZero <span className="font-semibold text-volt">admin</span>
          </Link>
          <nav className="flex flex-1 flex-wrap gap-1" aria-label="Admin">
            {tab(
              "todo",
              "/admin",
              <>
                To-do
                {open > 0 && <span className="rounded-full bg-electric px-2 py-0.5 text-xs text-white">{open}</span>}
              </>,
            )}
            {tab("sites", "/admin/sites", "Sites")}
            {tab("activity", "/admin/activity", "Activity")}
          </nav>
          <form action={adminSignOut} className="flex items-center gap-3 text-sm">
            <span className="hidden text-white/70 sm:inline">{admin}</span>
            <button className="font-bold text-white/80 underline-offset-4 hover:text-white hover:underline">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:py-8">{children}</main>
    </>
  );
}
