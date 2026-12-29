import Link from "next/link";
import type { Appointment } from "@/lib/ghl-api";
import type { SiteLead } from "@/lib/site-leads";
import type { Site } from "@/lib/types";
import { Badge, Card, btn } from "./Shell";
import { dashHref } from "./ui";

/** The SiteZero app (GoHighLevel, white-labeled at app.mysitezero.com). */
const APP = "https://app.mysitezero.com";
/** GoHighLevel's mobile app. It's listed as LeadConnector; owners sign in with their SiteZero email and password. */
const IOS_APP = "https://apps.apple.com/app/id1564302502";
const ANDROID_APP =
  "https://play.google.com/store/apps/details?id=com.LeadConnector";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** "Today, 2:30 PM", "Tomorrow, 9:00 AM" or "Fri, Jan 2, 9:00 AM", in the business's time zone. */
function dayTime(iso: string, timeZone: string): string {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone });
  const time = d.toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  if (day(d) === day(new Date())) return `Today, ${time}`;
  if (day(d) === day(new Date(Date.now() + 86400_000))) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString("en-US", { timeZone, weekday: "short", month: "short", day: "numeric" })}, ${time}`;
}

function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span aria-hidden="true" className="text-xl tracking-tight text-[#F5A524]">
      {"★".repeat(full)}
      <span className="text-line">{"★".repeat(5 - full)}</span>
    </span>
  );
}

/**
 * The top of the dashboard home for live sites: new requests, Google reviews and, on plans with
 * texting and booking, shortcuts into the SiteZero app and its phone app.
 */
export function Overview({
  site,
  embedded,
  leads,
  unread,
  appointments,
  timezone,
}: {
  site: Site;
  embedded: boolean;
  leads: SiteLead[];
  unread: number;
  /** Upcoming bookings from the app's calendars; null when they couldn't be read. */
  appointments: Appointment[] | null;
  timezone: string;
}) {
  const b = site.business;
  const appTools = Boolean(
    site.plan && site.plan !== "site" && site.ghlLocationId,
  );
  const loc = site.ghlLocationId;
  // Inside the app our page is a frame: open app pages in the app itself. On our own dashboard, a new tab.
  const appLink = (path: string) => ({
    href: `${APP}/v2/location/${loc}${path}`,
    target: embedded ? "_top" : "_blank",
    rel: "noopener",
  });
  const recent = leads.slice(0, 2);

  return (
    <div
      className={`grid items-stretch gap-6 ${appTools ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}
    >
      <Card className="flex flex-col">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-extrabold">Requests</h2>
          {unread > 0 && <Badge tone="info">{unread} new</Badge>}
        </div>
        {recent.length ? (
          <ul className="mt-4 flex flex-col gap-3">
            {recent.map((l) => (
              <li key={l.id} className="rounded-xl bg-surface px-4 py-3">
                <p className="font-bold">{l.name}</p>
                <p className="text-sm text-muted">
                  {[l.service, when(l.createdAt)].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-muted">
            No requests yet. When someone fills in your website&apos;s form, it
            shows up here and in your email.
          </p>
        )}
        <div className="mt-auto pt-5">
          <Link
            href={dashHref("/dashboard/leads", embedded)}
            className={btn.secondary}
          >
            {leads.length ? "See all requests" : "Open Leads"}
          </Link>
        </div>
      </Card>

      <Card className="flex flex-col">
        <h2 className="text-xl font-extrabold">Google reviews</h2>
        {b.rating ? (
          <>
            <p className="mt-3 flex items-center gap-3">
              <span className="text-4xl font-extrabold">
                {b.rating.toFixed(1)}
              </span>
              <Stars rating={b.rating} />
            </p>
            <p className="mt-1 text-muted">
              From {b.reviewCount ?? 0}{" "}
              {b.reviewCount === 1 ? "review" : "reviews"}. Your best ones show
              on your site.
            </p>
          </>
        ) : (
          <p className="mt-3 text-muted">
            We couldn&apos;t find Google reviews for your business yet.
          </p>
        )}
        <p className="mt-3 text-[15px]">
          {appTools
            ? "Review requests go out by text after each job you mark done in the app."
            : "More reviews help you show up on Google. Ask happy customers right after a job."}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {appTools ? (
            <a {...appLink("/reputation/overview")} className={btn.secondary}>
              Open reviews
            </a>
          ) : (
            b.googleMapsUri && (
              <a
                href={b.googleMapsUri}
                target="_blank"
                rel="noopener"
                className={btn.secondary}
              >
                See your Google profile
              </a>
            )
          )}
        </div>
      </Card>

      {appTools && (
        <Card dark className="flex flex-col">
          <h2 className="text-xl font-extrabold">Calls, texts and bookings</h2>
          <p className="mt-2 text-[#C9D6F5]">
            Missed-call texts, replies and appointments live in the SiteZero
            app.
          </p>
          {appointments && (
            <div className="mt-4">
              <p className="font-bold">Coming up</p>
              {appointments.length ? (
                <ul className="mt-2 flex flex-col gap-2">
                  {appointments.slice(0, 3).map((a) => (
                    <li key={a.id} className="rounded-xl bg-white/10 px-4 py-2.5">
                      <p className="font-semibold">{a.title}</p>
                      <p className="text-sm text-[#C9D6F5]">{dayTime(a.start, timezone)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-[#C9D6F5]">No appointments in the next 7 days.</p>
              )}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              {...appLink("/conversations/conversations")}
              className="inline-flex min-h-11 items-center rounded-xl bg-white px-5 font-bold text-navy hover:bg-sky"
            >
              Open inbox
            </a>
            <a
              {...appLink("/calendars/view")}
              className="inline-flex min-h-11 items-center rounded-xl border-2 border-white/30 px-5 font-bold text-white hover:border-white"
            >
              Open calendar
            </a>
          </div>
          <div className="mt-auto pt-5">
            <div className="border-t border-white/15 pt-5">
              <p className="font-bold">Get the phone app</p>
              <p className="mt-1 text-sm text-[#C9D6F5]">
                Get a notification the moment a customer texts or calls, and
                reply from the truck. It&apos;s called LeadConnector in the app
                stores. Sign in with your SiteZero email and password.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
                <a
                  href={IOS_APP}
                  target="_blank"
                  rel="noopener"
                  className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
                >
                  iPhone
                </a>
                <a
                  href={ANDROID_APP}
                  target="_blank"
                  rel="noopener"
                  className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
                >
                  Android
                </a>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
