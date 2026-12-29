"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setBooking } from "../actions";
import { btn } from "./ui";

/**
 * Online booking on the Plan page (Site + Leads and Site + AI):
 *   1. Connect Google, Outlook or iCloud in the SiteZero app, so busy times can't be booked.
 *   2. Turn on the website's "Book an estimate" button.
 */
export function BookingSetup({
  enabled,
  calendarName,
  bookingUrl,
  connectUrl,
  embedded,
}: {
  enabled: boolean;
  calendarName?: string;
  bookingUrl?: string;
  /** The app's calendar settings, where Google, Outlook and iCloud are connected. */
  connectUrl: string | null;
  embedded: boolean;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();

  const toggle = (on: boolean) =>
    start(async () => {
      const res = await setBooking(on).catch(() => ({ status: "error" as const, message: "That didn't save. Try again in a minute." }));
      setMsg({ ok: res.status === "saved", text: res.message ?? "" });
      if (res.status === "saved") router.refresh();
    });

  return (
    <div>
      <h2 className="text-xl font-extrabold">Online booking</h2>
      <p className="mt-2 max-w-2xl text-muted">Let customers pick a time for an estimate from your website. Bookings land in your SiteZero app calendar and phone app.</p>

      <ol className="mt-5 grid gap-4 md:grid-cols-2">
        <li className="rounded-xl border-2 border-line p-5">
          <p className="font-bold">Connect your calendar</p>
          <p className="mt-1 text-[15px] text-muted">
            Connect the Google, Outlook or iCloud calendar you already use. Times you&apos;re busy there can&apos;t be booked, and new bookings show up in it. In the app, open Calendar settings, then Connections.
          </p>
          <p className="mt-2 text-[15px] text-muted">Run your schedule in Jobber? Chat with us and we&apos;ll connect it.</p>
          {connectUrl && (
            <a href={connectUrl} target={embedded ? "_top" : "_blank"} rel="noopener" className={`${btn.secondary} ${btn.small} mt-4`}>
              Open calendar settings
            </a>
          )}
        </li>
        <li className="rounded-xl border-2 border-line p-5">
          <p className="font-bold">Book an estimate button</p>
          <p className="mt-1 text-[15px] text-muted">
            {enabled
              ? `On. Your website shows it next to the request form${calendarName ? ` and books into "${calendarName}"` : ""}.`
              : "Adds a Book an estimate button next to the request form on your website."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {enabled ? (
              <>
                {bookingUrl && (
                  <a href={bookingUrl} target="_blank" rel="noopener" className={`${btn.secondary} ${btn.small}`}>
                    See booking page
                  </a>
                )}
                <button type="button" disabled={pending} onClick={() => toggle(false)} className={`${btn.secondary} ${btn.small}`}>
                  {pending ? "Saving…" : "Turn off"}
                </button>
              </>
            ) : (
              <button type="button" disabled={pending} onClick={() => toggle(true)} className={`${btn.primary} ${btn.small}`}>
                {pending ? "Turning on…" : "Turn on booking"}
              </button>
            )}
          </div>
        </li>
      </ol>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`mt-4 text-sm font-semibold ${msg.ok ? "text-success" : "text-warning"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
