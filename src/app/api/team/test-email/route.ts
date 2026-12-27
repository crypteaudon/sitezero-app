import { NextResponse } from "next/server";
import { sendEmail, teamEmail } from "@/lib/email";

/** Temporary: sends one test email to the SiteZero team inbox to check GoHighLevel sending. */
export async function POST() {
  const ok = await sendEmail(
    teamEmail("Test email from the SiteZero app", [
      "If you can read this, the app is sending email through GoHighLevel from hello@mysitezero.com.",
      "It also created or updated your contact in the SiteZero sub-account.",
    ]),
  );
  return NextResponse.json({ ok, token: Boolean(process.env.GHL_PRIVATE_TOKEN) });
}
