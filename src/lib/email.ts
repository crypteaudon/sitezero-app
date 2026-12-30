import "server-only";

/**
 * Our own emails (not GoHighLevel's system emails), sent through GoHighLevel from the SiteZero
 * sub-account, so every email lands on the owner's contact record next to their texts and calls.
 * Goes out over the verified mail.mysitezero.com sending domain.
 *
 * Needs GHL_PRIVATE_TOKEN: a Private Integration token from the SiteZero sub-account with
 * contacts.write and conversations/message.write. Without it nothing is sent and callers carry on.
 */
const GHL_API = "https://services.leadconnectorhq.com";
const LOCATION = process.env.GHL_LOCATION_ID ?? "1ubwaUsyMIeuZ9u7tHgg"; // SiteZero sub-account
const FROM = process.env.EMAIL_FROM ?? "hello@mysitezero.com";
export const TEAM_INBOX = process.env.TEAM_EMAIL ?? "donald@mysitezero.com";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Contact name and tags for the GoHighLevel contact record. */
  name?: string;
  tags?: string[];
}

async function ghl(path: string, body: unknown): Promise<Response> {
  return fetch(`${GHL_API}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GHL_PRIVATE_TOKEN}`,
      Version: "2021-07-28",
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });
}

export async function sendEmail(email: Email): Promise<boolean> {
  if (!process.env.GHL_PRIVATE_TOKEN) return false;
  try {
    const up = await ghl("/contacts/upsert", {
      locationId: LOCATION,
      email: email.to,
      ...(email.name ? { name: email.name } : {}),
      tags: email.tags ?? [],
      source: "SiteZero app",
    });
    if (!up.ok) {
      console.error("email: contact upsert failed:", up.status, await up.text());
      return false;
    }
    const contactId = ((await up.json()) as { contact?: { id?: string } }).contact?.id;
    if (!contactId) return false;
    const res = await ghl("/conversations/messages", {
      type: "Email",
      contactId,
      emailFrom: FROM,
      subject: email.subject,
      html: email.html,
    });
    if (!res.ok) console.error("email send failed:", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("email send failed:", err);
    return false;
  }
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const LOGO = "https://mysitezero.com/brand/sitezero-logo.png";
const FONT = "Arial,Helvetica,sans-serif";

/** Shared layout: logo, white card, navy footer. `body` is trusted HTML built by the helpers below. */
export function layout({ preheader, body, footer }: { preheader: string; body: string; footer?: string }): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#EEF2FA;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF2FA;"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:14px;overflow:hidden;">
<tr><td style="padding:28px 32px 8px;"><img src="${LOGO}" width="150" alt="SiteZero" style="display:block;border:0;width:150px;height:auto;"></td></tr>
<tr><td style="padding:16px 32px 28px;font-family:${FONT};color:#1F2A44;font-size:16px;line-height:1.55;">${body}</td></tr>
<tr><td style="background:#0B1B3F;padding:20px 32px;font-family:${FONT};font-size:13px;line-height:1.6;color:#C9D3EA;text-align:center;">
${footer ?? `Questions? Just reply to this email.<br>&copy; ${new Date().getFullYear()} SiteZero &middot; <a href="https://mysitezero.com" style="color:#FFFFFF;">mysitezero.com</a>`}
</td></tr></table></td></tr></table></body></html>`;
}

export const h1 = (t: string) => `<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;color:#0B1B3F;">${esc(t)}</h1>`;
export const p = (html: string) => `<p style="margin:0 0 14px;">${html}</p>`;
export const button = (label: string, href: string) =>
  `<p style="margin:22px 0;"><a href="${esc(href)}" style="display:inline-block;background:#2563FF;color:#FFFFFF;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:8px;">${esc(label)}</a></p>`;
export const steps = (items: string[]) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 6px;">${items
    .map(
      (it, i) =>
        `<tr><td valign="top" style="padding:0 12px 12px 0;"><span style="display:inline-block;width:26px;height:26px;line-height:26px;border-radius:13px;background:#0B1B3F;color:#fff;text-align:center;font-weight:bold;font-size:14px;">${i + 1}</span></td><td style="padding:2px 0 12px;font-size:15px;line-height:1.5;">${it}</td></tr>`,
    )
    .join("")}</table>`;
export { esc };

/** Sent when a purchase puts a site live: the dashboard first, the app only on plans that include it. */
export function liveEmail(o: { to: string; business: string; siteUrl: string; manageUrl: string | null; plan?: string | null }): Email {
  const appTools = o.plan === "leads" || o.plan === "ai";
  const dash = o.manageUrl ?? "https://mysitezero.com/dashboard";
  const stepsList = [
    `<strong>Add your logo and job photos</strong> in your dashboard. Real photos of your work make the biggest difference.`,
    `<strong>Connect your domain</strong> from the Domain tab: use one you own, or get a new one at cost.`,
    ...(appTools
      ? [
          `<strong>Set up texting and booking.</strong> Look for <strong>&ldquo;Your SiteZero account is ready&rdquo;</strong> in your inbox and set a password for the messaging app. Then get the LeadConnector app on your phone, sign in with that email and password, and you&rsquo;ll hear about every call and text.`,
        ]
      : []),
  ];
  const body =
    h1(`${o.business} is live`) +
    p(`Thanks for choosing SiteZero. Your website is published at <a href="${esc(o.siteUrl)}" style="color:#2563FF;">${esc(o.siteUrl.replace(/^https?:\/\//, ""))}</a>.`) +
    p(`Everything for your website lives in your SiteZero dashboard: your words and photos, design, domain, requests from your website form, and billing.`) +
    button("Open your dashboard", dash) +
    `<p style="margin:8px 0 6px;font-size:16px;color:#0B1B3F;"><strong>Your next ${stepsList.length} steps</strong></p>` +
    steps(stepsList) +
    p(`<a href="${esc(o.siteUrl)}" style="color:#2563FF;">View your website</a>`) +
    p(`<span style="font-size:14px;color:#5B6478;">${o.manageUrl ? "The dashboard button is your private link and signs you in. " : ""}You can also sign in any time at <a href="https://mysitezero.com/login" style="color:#2563FF;">mysitezero.com/login</a> with a password (create one under Plan &amp; billing) or an emailed link.</span>`);
  const textSteps = [
    "Add your logo and job photos in your dashboard.",
    "Connect your domain from the Domain tab.",
    ...(appTools ? ['Look for "Your SiteZero account is ready" and set a password for the messaging app, then get the LeadConnector app on your phone and sign in with that email and password.'] : []),
  ];
  return {
    to: o.to,
    name: o.business,
    tags: ["sitezero-customer"],
    subject: `${o.business} is live on SiteZero`,
    html: layout({ preheader: "Your website is published. Open your dashboard to make it yours.", body }),
    text: `${o.business} is live: ${o.siteUrl}\n\nOpen your dashboard${o.manageUrl ? " (private link, keep it to yourself)" : ""}: ${dash}\n\nSign in any time at https://mysitezero.com/login with a password (create one under Plan & billing) or an emailed link.\n\nNext steps:\n${textSteps.map((t, i) => `${i + 1}. ${t}`).join("\n")}\n\nQuestions? Just reply to this email.`,
  };
}

export function domainConnectedEmail(o: { to: string; business: string; domain: string }): Email {
  const url = `https://${o.domain}`;
  const body =
    h1(`${o.domain} is connected`) +
    p(`${esc(o.business)}'s website now opens at <a href="${esc(url)}" style="color:#2563FF;">${esc(o.domain)}</a>, with a secure https connection.`) +
    button("Open your website", url) +
    p(`If you had a website somewhere else, you can cancel that hosting plan now. Keep your domain registration where it is, and leave your email settings as they are.`);
  return {
    to: o.to,
    name: o.business,
    tags: ["sitezero-customer"],
    subject: `${o.domain} is connected to your new website`,
    html: layout({ preheader: `Your website now opens at ${o.domain}.`, body }),
    text: `${o.business}'s website now opens at ${url} (secure https).\n\nIf you had a website somewhere else, you can cancel that hosting plan now. Keep your domain registration where it is, and leave your email settings as they are.\n\nQuestions? Just reply to this email.`,
  };
}

/** A new request from the owner's website form. Phone first: most owners call back from the truck. */
export function leadEmail(o: { to: string; business: string; lead: { name: string; phone: string; service?: string | null; budget?: string | null; message?: string | null }; leadsUrl: string | null }): Email {
  const l = o.lead;
  const tel = l.phone.replace(/[^\d+]/g, "");
  const rows: [string, string][] = [["Name", esc(l.name)], ["Phone", `<a href="tel:${esc(tel)}" style="color:#2563FF;">${esc(l.phone)}</a>`]];
  if (l.service) rows.push(["Needs", esc(l.service)]);
  if (l.budget) rows.push(["Budget", esc(l.budget)]);
  if (l.message) rows.push(["Details", esc(l.message).replace(/\n/g, "<br>")]);
  const table =
    `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:4px 0 18px;border-collapse:collapse;">` +
    rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;font-size:15px;color:#5B6478;vertical-align:top;width:90px;">${k}</td><td style="padding:8px 0;font-size:16px;color:#0B1B3F;">${v}</td></tr>`).join("") +
    `</table>`;
  const body =
    h1(`New request from ${l.name}`) +
    p(`Someone just asked for help through ${esc(o.business)}'s website. Calling back quickly wins most jobs.`) +
    table +
    button(`Call ${l.name}`, `tel:${tel}`) +
    (o.leadsUrl ? p(`<a href="${esc(o.leadsUrl)}" style="color:#2563FF;">See all your requests</a>`) : "") +
    p(`<span style="font-size:14px;color:#5B6478;">Replies to this email come to SiteZero, not to ${esc(l.name)}. Call or text them at ${esc(l.phone)}.</span>`);
  const text = [`New request from ${l.name} through ${o.business}'s website.`, ``, `Phone: ${l.phone}`, l.service ? `Needs: ${l.service}` : "", l.budget ? `Budget: ${l.budget}` : "", l.message ? `Details: ${l.message}` : "", o.leadsUrl ? `\nAll your requests: ${o.leadsUrl}` : ""].filter((x) => x !== "").join("\n");
  return {
    to: o.to,
    name: o.business,
    tags: ["sitezero-customer"],
    subject: `New request: ${l.name}${l.service ? ` (${l.service})` : ""}`,
    html: layout({ preheader: `${l.name} · ${l.phone}`, body }),
    text,
  };
}

/** Sent right after someone builds their own preview on mysitezero.com. */
export function previewBuiltEmail(o: { to: string; business: string; previewUrl: string; claimUrl: string }): Email {
  const body =
    h1(`Your website for ${o.business} is ready`) +
    p(`Here's the private link to the website we built from your Google listing. It works on phones, and nobody else can see it until you decide to put it live.`) +
    button("See your website", o.previewUrl) +
    p(`Like it? Put it live from $47 a month. No contract, and the domain is registered in your business's name.`) +
    p(`<a href="${esc(o.claimUrl)}" style="color:#2563FF;font-weight:bold;">Put my website live</a>`) +
    p(`<span style="font-size:14px;color:#5B6478;">Want something changed first? Just reply to this email and tell us what.</span>`);
  return {
    to: o.to,
    name: o.business,
    tags: ["sitezero-preview"],
    subject: `Your website for ${o.business} is ready`,
    html: layout({ preheader: "Your private preview link is inside.", body }),
    text: `Your website for ${o.business} is ready.\n\nSee it: ${o.previewUrl}\n\nLike it? Put it live from $47 a month, no contract: ${o.claimUrl}\n\nWant something changed first? Just reply to this email.`,
  };
}

const ADMIN_TODO_URL = `https://${process.env.NEXT_PUBLIC_APP_DOMAIN || "mysitezero.com"}/admin/todo`;

/** Internal notice to the SiteZero team. */
export function teamEmail(subject: string, lines: string[]): Email {
  return {
    to: TEAM_INBOX,
    tags: ["sitezero-team"],
    subject: `[SiteZero] ${subject}`,
    html: layout({ preheader: subject, body: h1(subject) + lines.map((l) => p(esc(l))).join("") + button("Open the to-do list", ADMIN_TODO_URL) }),
    text: `${lines.join("\n")}\n\nTo-do list: ${ADMIN_TODO_URL}`,
  };
}
