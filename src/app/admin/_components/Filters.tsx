import Link from "next/link";
import { btn, field } from "./ui";

/** Search box + dropdown filters for a list page. Submits as a GET so the URL holds the filter. */
export function Filters({
  q,
  placeholder,
  selects = [],
  hidden = {},
}: {
  q: string;
  placeholder: string;
  selects?: { name: string; label: string; value: string; options: { value: string; label: string }[] }[];
  /** Values kept when filtering (like the current sort). */
  hidden?: Record<string, string>;
}) {
  return (
    <form className="flex flex-col gap-2 sm:flex-row" role="search">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <input name="q" type="search" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className={field} />
      {selects.map((s) => (
        <select key={s.name} name={s.name} defaultValue={s.value} aria-label={s.label} className={`${field} sm:w-48`}>
          {s.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      <button className={`${btn.primary} min-h-11 px-6`}>Filter</button>
    </form>
  );
}

/** Segmented tabs that set one query parameter. */
export function Tabs({ base, param, value, tabs }: { base: string; param: string; value: string; tabs: { value: string; label: string; count?: number }[] }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1 text-sm font-bold">
      {tabs.map((t) => (
        <Link
          key={t.value}
          href={(t.value ? `${base}?${param}=${t.value}` : base) as "/admin"}
          aria-current={value === t.value ? "page" : undefined}
          className={`rounded-lg px-3 py-1.5 ${value === t.value ? "bg-navy text-white" : "text-muted hover:text-navy"}`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 opacity-70">{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
