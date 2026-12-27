import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, loadQueue, TASK_LABEL, type QueueItem } from "@/lib/admin";
import { markItem } from "./actions";
import { AdminShell } from "./_components/AdminShell";
import { ago, btn, Panel, Pill, when } from "./_components/ui";

export default function AdminHome() {
  return (
    <Suspense>
      <Queue />
    </Suspense>
  );
}

const URGENT = new Set(["domain_failed", "domain_mismatch", "link_account"]);

async function Queue() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const { open, done } = await loadQueue();

  return (
    <AdminShell admin={admin} active="todo">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">To-do</h1>
        <p className="text-muted">{open.length ? `${open.length} open, oldest first. Urgent items are marked.` : "Nothing waiting. New requests and notices land here and in the team inbox."}</p>
      </div>

      {open.length > 0 && (
        <ul className="flex flex-col gap-3">
          {open.map((item) => (
            <li key={item.id}>
              <Item item={item} />
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <Panel title="Recently done">
          <ul className="flex flex-col divide-y divide-line">
            {done.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-muted">
                    {when(item.doneAt)} · {item.doneBy}
                  </p>
                </div>
                <form action={markItem}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="source" value={item.source} />
                  <input type="hidden" name="reopen" value="1" />
                  <button className="text-sm font-bold text-electric-deep underline-offset-4 hover:underline">Reopen</button>
                </form>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </AdminShell>
  );
}

function Item({ item }: { item: QueueItem }) {
  return (
    <article className={`rounded-2xl border bg-white p-5 ${URGENT.has(item.kind) ? "border-[#F3C4C4]" : "border-line"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={URGENT.has(item.kind) ? "danger" : item.kind === "message" ? "plain" : "info"}>{TASK_LABEL[item.kind] ?? item.kind}</Pill>
        <span className="text-sm text-muted" title={when(item.createdAt)}>
          {ago(item.createdAt)}
        </span>
      </div>
      <h2 className="mt-2 text-lg font-extrabold">{item.title}</h2>
      <p className="mt-1 whitespace-pre-line text-[15px] text-muted">{item.detail}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <form action={markItem}>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="source" value={item.source} />
          <button className={btn.primary}>Mark done</button>
        </form>
        {item.siteSlug && (
          <Link href={`/admin/sites/${item.siteSlug}`} className={btn.secondary}>
            Open site
          </Link>
        )}
        {item.email && (
          <a href={`mailto:${item.email}`} className={btn.secondary}>
            Email {item.email}
          </a>
        )}
      </div>
    </article>
  );
}
