import type { ReactNode } from "react";

/** A dashboard link that keeps embed mode. */
export function dashHref(path: string, embedded: boolean): string {
  if (!embedded) return path;
  const [base, hash] = path.split("#");
  return `${base}${base.includes("?") ? "&" : "?"}embed=1${hash ? `#${hash}` : ""}`;
}

export function Badge({ tone, children }: { tone: "live" | "warn" | "info"; children: ReactNode }) {
  const c = tone === "live" ? "bg-[#E6F6EF] text-success" : tone === "warn" ? "bg-[#FDF1E3] text-warning" : "bg-sky text-electric-deep";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide ${c}`}>
      <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-current" />
      {children}
    </span>
  );
}

export const btn = {
  primary: "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-electric px-6 font-bold text-white hover:bg-electric-deep disabled:opacity-60",
  secondary: "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-line px-6 font-bold text-navy hover:border-navy disabled:opacity-60",
  small: "min-h-9 px-4 text-sm",
};
