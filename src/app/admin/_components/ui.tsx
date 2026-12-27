import type { ReactNode } from "react";

export function Pill({ tone = "info", children }: { tone?: "live" | "warn" | "info" | "danger" | "plain"; children: ReactNode }) {
  const c = {
    live: "bg-[#E6F6EF] text-success",
    warn: "bg-[#FDF1E3] text-warning",
    info: "bg-sky text-electric-deep",
    danger: "bg-[#FDECEC] text-danger",
    plain: "bg-white text-muted border border-line",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${c}`}>{children}</span>;
}

export function Panel({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-extrabold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export const field = "min-h-11 w-full rounded-xl border-2 border-line bg-white px-3 text-base focus:border-electric focus:outline-none";
export const btn = {
  primary: "inline-flex min-h-10 items-center justify-center rounded-xl bg-electric px-4 text-sm font-bold text-white hover:bg-electric-deep disabled:opacity-60",
  secondary: "inline-flex min-h-10 items-center justify-center rounded-xl border-2 border-line bg-white px-4 text-sm font-bold text-navy hover:border-navy disabled:opacity-60",
  danger: "inline-flex min-h-10 items-center justify-center rounded-xl border-2 border-[#F3C4C4] bg-white px-4 text-sm font-bold text-danger hover:border-danger disabled:opacity-60",
};

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
const fmtDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
export const when = (iso: string | null | undefined) => (iso ? fmt.format(new Date(iso)) : "—");
export const day = (iso: string | null | undefined) => (iso ? fmtDay.format(new Date(iso)) : "—");

export function ago(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export const STATUS_TONE: Record<string, "live" | "warn" | "info" | "plain"> = { active: "live", preview: "info", cancelled: "plain" };
export const TEXTING_LABEL: Record<string, string> = { needs_info: "Needs details", in_review: "Waiting", approved: "Approved", rejected: "Needs changes" };
export const TEXTING_TONE: Record<string, "live" | "warn" | "info" | "danger"> = { needs_info: "warn", in_review: "info", approved: "live", rejected: "danger" };
export const PLAN_LABEL: Record<string, string> = { site: "Site", leads: "Site + Leads", ai: "Site + AI" };
