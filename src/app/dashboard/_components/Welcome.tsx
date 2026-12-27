import Link from "next/link";
import type { Site } from "@/lib/types";
import { dismissWelcome } from "../actions";
import { dashHref } from "./ui";

/** First sign-in after going live: what to do first, in order. Hidden once dismissed. */
export function Welcome({ site, embedded }: { site: Site; embedded: boolean }) {
  const c = site.content;
  const steps = [
    {
      done: Boolean(c.logo || site.business.logo) && Boolean(c.photos?.length),
      title: "Add your logo and job photos",
      body: "Real photos of your work make the biggest difference. You can also text photos to your site from your phone.",
      href: "/dashboard/content",
      cta: "Open Content",
    },
    {
      done: Boolean(c.about && c.services?.length),
      title: "Check your services and a few words about you",
      body: "Make sure the services and service areas match what you actually do.",
      href: "/dashboard/content",
      cta: "Review content",
    },
    {
      done: Boolean(site.customDomain),
      title: "Connect your domain",
      body: "Use a domain you already own, or ask us to set one up for you.",
      href: "/dashboard/domain",
      cta: "Connect domain",
    },
  ];
  return (
    <section aria-labelledby="welcome-heading" className="mb-6 rounded-[20px] bg-navy p-6 text-white md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="welcome-heading" className="text-2xl font-extrabold md:text-3xl" style={{ fontStretch: "112%" }}>
            Welcome to SiteZero
          </h2>
          <p className="mt-2 max-w-xl text-white/80">
            {site.business.name} is live. These three steps make the site truly yours. Most owners finish in about ten minutes.
          </p>
        </div>
        <form action={dismissWelcome}>
          <button type="submit" className="rounded-full px-4 py-2 font-semibold text-white/80 ring-1 ring-white/30 hover:text-white">
            Hide this
          </button>
        </form>
      </div>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded-2xl bg-white/10 p-5">
            <span
              className={`grid size-8 place-items-center rounded-full font-bold ${s.done ? "bg-emerald-400 text-navy" : "bg-white text-navy"}`}
              aria-hidden="true"
            >
              {s.done ? "✓" : i + 1}
            </span>
            <h3 className="mt-3 font-bold">
              {s.title}
              {s.done && <span className="sr-only"> (done)</span>}
            </h3>
            <p className="mt-1 flex-1 text-sm text-white/75">{s.body}</p>
            <Link href={dashHref(s.href, embedded)} className="mt-4 font-semibold text-white underline underline-offset-4">
              {s.cta}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
