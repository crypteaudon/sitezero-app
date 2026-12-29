"use client";

import { useState } from "react";
import { submitLead } from "@/lib/lead-actions";
import { BUDGET_UNSURE } from "../budgets";

interface Props {
  /** The site's slug: a live site's requests go to the owner's Leads page and email. */
  siteSlug: string;
  businessName: string;
  phone?: string;
  isPreview: boolean;
  services: string[];
  /** Short version for the hero: no details box */
  compact?: boolean;
  submitLabel?: string;
  /** Budget choices (higher-ticket trades); asked after the service */
  budgets?: string[];
  /** Class names so each template can style the form its own way */
  classes: { field: string; label: string; button: string; note: string };
}

/**
 * Service request form. On a preview it doesn't send anything: it explains that the form
 * goes live once the owner claims the site. On a live site the request is saved for the owner's
 * Leads page and emailed to them.
 */
export function RequestForm({ siteSlug, businessName, phone, isPreview, services, classes, compact = false, submitLabel = "Request service", budgets }: Props) {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // When the form appeared: requests sent faster than a person could type are dropped as spam.
  const [startedAt] = useState(() => Date.now());

  if (sent) {
    return (
      <div role="status" className={classes.note}>
        {isPreview ? (
          <>
            This is a preview, so the request wasn&apos;t sent. The form starts sending requests to {businessName}{" "}
            once they claim this site.{phone ? ` For now, call ${phone}.` : ""}
          </>
        ) : (
          <>Request sent. {businessName} will get back to you soon.</>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (isPreview) {
          setSent(true);
          return;
        }
        setSending(true);
        setError(null);
        const data = new FormData(e.currentTarget);
        data.set("site", siteSlug);
        data.set("_t", String(startedAt));
        data.set("page", window.location.pathname);
        try {
          const res = await submitLead(data);
          if (res.ok) setSent(true);
          else setError(res.message);
        } catch {
          setError("Something went wrong sending your request. Please call instead.");
        } finally {
          setSending(false);
        }
      }}
      className={compact ? "grid gap-3" : "grid gap-4"}
    >
      <label className={classes.label}>
        Your name
        <input required name="name" autoComplete="name" className={classes.field} />
      </label>
      <label className={classes.label}>
        Phone
        <input required name="phone" type="tel" autoComplete="tel" className={classes.field} />
      </label>
      <label className={classes.label}>
        What do you need help with?
        <select name="service" className={classes.field} defaultValue="">
          <option value="" disabled>
            Choose a service
          </option>
          {services.map((s) => (
            <option key={s}>{s}</option>
          ))}
          <option>Something else</option>
        </select>
      </label>
      {budgets && (
        <label className={classes.label}>
          Rough budget
          <select name="budget" className={classes.field} defaultValue="">
            <option value="" disabled>
              Choose a range
            </option>
            {budgets.map((b) => (
              <option key={b}>{b}</option>
            ))}
            <option>{BUDGET_UNSURE}</option>
          </select>
        </label>
      )}
      {!compact && (
        <label className={classes.label}>
          Details
          <textarea name="message" rows={3} className={classes.field} />
        </label>
      )}
      {/* Left empty by people; bots fill it in. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      {error && (
        <p role="alert" className={classes.note}>
          {error}
          {phone ? ` ${phone}` : ""}
        </p>
      )}
      <button type="submit" disabled={sending} className={classes.button}>
        {sending ? "Sending…" : submitLabel}
      </button>
    </form>
  );
}
