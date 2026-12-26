"use client";

import { useState } from "react";
import { BUDGET_UNSURE } from "../budgets";

interface Props {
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
 * goes live once the owner claims the site. Live sites will use the GoHighLevel form instead.
 */
export function RequestForm({ businessName, phone, isPreview, services, classes, compact = false, submitLabel = "Request service", budgets }: Props) {
  const [sent, setSent] = useState(false);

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
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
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
      <button type="submit" className={classes.button}>
        {submitLabel}
      </button>
    </form>
  );
}
