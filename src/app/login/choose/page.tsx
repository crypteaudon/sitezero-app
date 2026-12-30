import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PICK_COOKIE, readPickToken, sitesFor } from "@/lib/owner-login";
import { brand } from "../../brand-font";
import { Wordmark } from "../../Wordmark";
import { btn } from "../../dashboard/_components/ui";
import { chooseSite } from "../actions";

export const metadata: Metadata = { title: "Choose a website | SiteZero", robots: { index: false, follow: false } };

export default function ChoosePage() {
  return (
    <div className={`${brand.variable} grid min-h-dvh place-items-center bg-surface px-5 py-10 font-brand text-navy`}>
      <div className="w-full max-w-md">
        <div className="mb-6">
          <Wordmark />
        </div>
        <div className="rounded-[20px] border border-line bg-white p-7 shadow-[0_8px_24px_rgba(11,27,63,.08)]">
          <h1 className="text-3xl font-extrabold tracking-tight" style={{ fontStretch: "112%" }}>
            Which website?
          </h1>
          <p className="mt-2 text-muted">You manage more than one. Pick the one to open. You can switch by signing in again.</p>
          <Suspense>
            <Sites />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function Sites() {
  const email = readPickToken((await cookies()).get(PICK_COOKIE)?.value);
  if (!email) redirect("/login");
  const sites = await sitesFor(email);
  if (!sites.length) redirect("/login");
  return (
    <form action={chooseSite} className="mt-6 flex flex-col gap-3">
      {sites.map((s) => (
        <button key={s.id} name="site" value={s.id} className={`${btn.secondary} justify-start text-left`}>
          {s.name}
        </button>
      ))}
    </form>
  );
}
