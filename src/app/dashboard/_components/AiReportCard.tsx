import Link from "next/link";
import { ENGINE_NAMES, type AiReport } from "@/lib/ai-report";
import type { Site } from "@/lib/types";
import { Card } from "./Shell";
import { dashHref } from "./ui";

const monthDay = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });

function Bar({ value, total }: { value: number; total: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
      <div className="h-full rounded-full bg-[#7CF0B6]" style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
    </div>
  );
}

/**
 * The owner's AI visibility report. Site + AI sees the whole thing with past months; other plans see
 * the teaser's headline and a pointer to Site + AI. Answer text is never shown, only what we found in it.
 */
export function AiReportCard({ site, reports, embedded }: { site: Site; reports: AiReport[]; embedded: boolean }) {
  const ai = site.plan === "ai";
  const done = reports.filter((r) => r.status === "done" && r.summary);
  const latest = ai ? done.find((r) => r.kind === "full") ?? done[0] : done[0];
  const s = latest?.summary;

  if (!latest || !s) {
    return (
      <Card dark>
        <h2 className="text-xl font-extrabold">AI visibility report</h2>
        <p className="mt-2 max-w-2xl text-[#C9D6F5]">
          More homeowners now ask ChatGPT, Gemini and Perplexity who to hire. This report shows whether they name you when someone asks for your trade in your town.
          {ai ? " Your first report is on its way. We'll send you a message when it's ready." : " Monthly reports are included with Site + AI."}
        </p>
        {!ai && (
          <Link href={dashHref("/dashboard/plan", embedded)} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-white px-6 font-bold text-navy hover:bg-sky">
            See Site + AI
          </Link>
        )}
      </Card>
    );
  }

  const full = ai && latest.kind === "full";
  const history = ai ? done.filter((r) => r.kind === "full" && r.id !== latest.id).slice(0, 5) : [];

  return (
    <Card dark>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-extrabold">AI visibility report</h2>
        <p className="text-sm text-[#C9D6F5]">Checked {monthDay(latest.createdAt)}</p>
      </div>

      <p className="mt-4 text-4xl font-extrabold">
        {s.mentioned} <span className="text-xl font-bold text-[#C9D6F5]">of {s.total} answers named you</span>
      </p>
      <p className="mt-2 max-w-2xl text-[#C9D6F5]">
        We asked {latest.prompts.length} questions a homeowner in {site.business.city || "your area"} might ask, such as &ldquo;{latest.prompts[0]}&rdquo;
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {s.byEngine.map((e) => (
          <li key={e.engine} className="flex flex-col gap-2">
            <span className="flex justify-between font-semibold">
              {ENGINE_NAMES[e.engine]}
              <span>
                {e.mentioned} of {e.total}
              </span>
            </span>
            <Bar value={e.mentioned} total={e.total} />
          </li>
        ))}
      </ul>

      {full ? (
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          {s.competitors.length > 0 && (
            <section>
              <h3 className="font-bold">Who they named</h3>
              <ul className="mt-2 flex flex-col gap-1 text-[#C9D6F5]">
                {s.competitors.map((c) => (
                  <li key={c.name} className="flex justify-between gap-4">
                    <span className="truncate">{c.name}</span>
                    <span className="shrink-0">
                      {c.count} {c.count === 1 ? "answer" : "answers"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {s.sources.length > 0 && (
            <section>
              <h3 className="font-bold">Sites they relied on</h3>
              <ul className="mt-2 flex flex-col gap-1 text-[#C9D6F5]">
                {s.sources.slice(0, 6).map((x) => (
                  <li key={x.domain} className="flex justify-between gap-4">
                    <span className="truncate">{x.domain}</span>
                    <span className="shrink-0">
                      {x.count} {x.count === 1 ? "answer" : "answers"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {s.tips.length > 0 && (
            <section className="md:col-span-2">
              <h3 className="font-bold">What can help</h3>
              <ul className="mt-2 flex list-disc flex-col gap-2 pl-5 text-[#C9D6F5]">
                {s.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-[#C9D6F5]/80">AI answers change from day to day and from person to person, so treat this as a snapshot, not a ranking.</p>
            </section>
          )}
          {history.length > 0 && (
            <section className="md:col-span-2">
              <h3 className="font-bold">Earlier reports</h3>
              <p className="mt-2 text-[#C9D6F5]">
                {history.map((r) => `${new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "America/New_York" })}: ${r.summary!.mentioned} of ${r.summary!.total}`).join(" · ")}
              </p>
            </section>
          )}
        </div>
      ) : (
        <div className="mt-8 border-t border-white/15 pt-6">
          <p className="max-w-2xl text-[#C9D6F5]">
            {s.competitors.length
              ? `They named ${s.competitors.length} other ${s.competitors.length === 1 ? "business" : "businesses"} too. `
              : ""}
            Site + AI checks every month and shows who they recommend, the sites they rely on and what can help you come up more often.
          </p>
          {!ai && (
            <Link href={dashHref("/dashboard/plan", embedded)} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-white px-6 font-bold text-navy hover:bg-sky">
              See Site + AI
            </Link>
          )}
        </div>
      )}
    </Card>
  );
}
