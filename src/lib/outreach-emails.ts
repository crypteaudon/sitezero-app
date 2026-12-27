import "server-only";
import { button, esc, layout, p, type Email } from "./email";

/**
 * Preview outreach: the first "your site is ready" email and two follow-ups.
 *
 * These go to business owners who didn't ask, so they must be sent from a separate outreach
 * domain/tool (never Resend or mysitezero.com's main mail), and every one carries:
 * who we are, why they got it, a one-click way to remove the preview and stop emails,
 * and our postal address (CAN-SPAM). No claims we can't back up.
 */
/** Our mailing address, shown in every outreach email (CAN-SPAM). */
export const POSTAL_ADDRESS = process.env.OUTREACH_POSTAL_ADDRESS ?? "8735 Dunwoody Place Ste 6, Atlanta, GA 30350";

export interface OutreachInput {
  to: string;
  firstName?: string | null;
  business: string;
  city?: string | null;
  trade: string; // e.g. "roofing"
  previewUrl: string;
  claimUrl: string;
  removeUrl: string;
  postalAddress?: string; // defaults to POSTAL_ADDRESS
  rating?: number | null;
  reviewCount?: number | null;
}

const hi = (o: OutreachInput) => `Hi ${esc(o.firstName?.trim() || "there")},`;

function footer(o: OutreachInput): string {
  return `You're getting this because ${esc(o.business)} is listed publicly on Google and we built it a free website preview.<br>
<a href="${esc(o.removeUrl)}" style="color:#FFFFFF;">Remove my preview and stop these emails</a><br>
SiteZero &middot; ${esc(o.postalAddress ?? POSTAL_ADDRESS)}`;
}

function textFooter(o: OutreachInput): string {
  return `\n\n---\nYou're getting this because ${o.business} is listed publicly on Google and we built it a free website preview.\nRemove the preview and stop these emails: ${o.removeUrl}\nSiteZero, ${o.postalAddress ?? POSTAL_ADDRESS}`;
}

/** Day 0: the preview is ready. */
export function previewReadyEmail(o: OutreachInput): Email {
  const where = o.city ? ` in ${esc(o.city)}` : "";
  const reviews =
    o.rating && o.reviewCount
      ? ` Your ${o.rating.toFixed(1)}-star rating from ${o.reviewCount} Google reviews is front and center.`
      : "";
  const body =
    p(hi(o)) +
    p(`I noticed ${esc(o.business)} doesn't have a website, so I built one for you. It's already done, and it's private until you decide.${esc(reviews)}`) +
    button("See your website", o.previewUrl) +
    p(`It uses your public business details${where}, works on phones, and includes the basics search engines look for when people search for ${esc(o.trade)}.`) +
    p(`If you like it, you can put it live from $47 a month. No contract, and the domain is registered in your name. If not, no hard feelings: one click below removes it.`) +
    p(`Donald<br>SiteZero`);
  return {
    to: o.to,
    subject: `I built a website for ${o.business}`,
    html: layout({ preheader: "It's already done and private until you decide.", body, footer: footer(o) }),
    text: `Hi ${o.firstName?.trim() || "there"},\n\nI noticed ${o.business} doesn't have a website, so I built one for you. It's already done, and it's private until you decide.${reviews}\n\nSee it: ${o.previewUrl}\n\nIf you like it, you can put it live from $47 a month. No contract, and the domain is registered in your name. If not, the link below removes it.\n\nDonald\nSiteZero${textFooter(o)}`,
  };
}

/** Day 3: short nudge. */
export function followUpOneEmail(o: OutreachInput): Email {
  const body =
    p(hi(o)) +
    p(`Quick follow-up on the website I built for ${esc(o.business)}. It's still here if you'd like a look:`) +
    button("See your website", o.previewUrl) +
    p(`Want something changed first, like photos, services or the colors? Just reply and tell me. I'll update it before you decide.`) +
    p(`Donald`);
  return {
    to: o.to,
    subject: `Re: I built a website for ${o.business}`,
    html: layout({ preheader: "Still here if you'd like a look.", body, footer: footer(o) }),
    text: `Quick follow-up on the website I built for ${o.business}. It's still here: ${o.previewUrl}\n\nWant something changed first? Just reply and tell me.\n\nDonald${textFooter(o)}`,
  };
}

/** Day 7: last email, then we stop. */
export function followUpLastEmail(o: OutreachInput): Email {
  const body =
    p(hi(o)) +
    p(`Last note from me about ${esc(o.business)}'s website. I'll keep the preview up for a few more days, then take it down. You won't hear from me again after this.`) +
    button("Put my website live", o.claimUrl) +
    p(`If now isn't the right time, that's completely fine.`) +
    p(`Donald`);
  return {
    to: o.to,
    subject: `Taking down ${o.business}'s preview soon`,
    html: layout({ preheader: "Last note: the preview comes down in a few days.", body, footer: footer(o) }),
    text: `Last note from me about ${o.business}'s website. I'll keep the preview up for a few more days, then take it down. You won't hear from me again.\n\nPut it live: ${o.claimUrl}${textFooter(o)}`,
  };
}
