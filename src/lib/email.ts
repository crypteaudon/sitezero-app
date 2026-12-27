import "server-only";

/**
 * Our own emails (not GoHighLevel's), sent through Resend from the mysitezero.com domain.
 * Without RESEND_API_KEY nothing is sent and callers carry on.
 */
const FROM = process.env.EMAIL_FROM ?? "SiteZero <hello@mysitezero.com>";
const REPLY_TO = process.env.EMAIL_REPLY_TO ?? "donald@mysitezero.com";
export const TEAM_INBOX = process.env.TEAM_EMAIL ?? "donald@mysitezero.com";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(email: Email): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, reply_to: REPLY_TO, ...email }),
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

/** Sent when a purchase puts a site live: link to the site and the owner's private dashboard link. */
export function liveEmail(o: { to: string; business: string; siteUrl: string; manageUrl: string | null }): Email {
  const name = esc(o.business);
  const body =
    h1(`${o.business} is live`) +
    p(`Thanks for choosing SiteZero. Your website is published at <a href="${esc(o.siteUrl)}" style="color:#2563FF;">${esc(o.siteUrl.replace(/^https?:\/\//, ""))}</a>.`) +
    button("View your website", o.siteUrl) +
    `<p style="margin:8px 0 6px;font-size:16px;color:#0B1B3F;"><strong>Your next three steps</strong></p>` +
    steps([
      `Check your inbox for <strong>&ldquo;Your SiteZero account is ready&rdquo;</strong> and set your password.`,
      `Sign in at <a href="https://app.mysitezero.com" style="color:#2563FF;">app.mysitezero.com</a> and open <strong>Website</strong> to add your logo and job photos.`,
      `Connect your own domain from the <strong>Domain</strong> tab when you're ready.`,
    ]) +
    (o.manageUrl
      ? p(`<span style="font-size:14px;color:#5B6478;">You can also manage ${name}'s website any time with your private link: <a href="${esc(o.manageUrl)}" style="color:#2563FF;">open your dashboard</a>. Keep it to yourself, it signs you in.</span>`)
      : "");
  return {
    to: o.to,
    subject: `${o.business} is live on SiteZero`,
    html: layout({ preheader: "Your website is published. Here's what to do next.", body }),
    text: `${o.business} is live: ${o.siteUrl}\n\nNext steps:\n1. Check your inbox for "Your SiteZero account is ready" and set your password.\n2. Sign in at https://app.mysitezero.com and open Website to add your logo and photos.\n3. Connect your own domain from the Domain tab when you're ready.\n${o.manageUrl ? `\nYour private dashboard link (keep it to yourself): ${o.manageUrl}\n` : ""}\nQuestions? Just reply to this email.`,
  };
}

/** Internal notice to the SiteZero team. */
export function teamEmail(subject: string, lines: string[]): Email {
  return {
    to: TEAM_INBOX,
    subject: `[SiteZero] ${subject}`,
    html: layout({ preheader: subject, body: h1(subject) + lines.map((l) => p(esc(l))).join("") }),
    text: lines.join("\n"),
  };
}
