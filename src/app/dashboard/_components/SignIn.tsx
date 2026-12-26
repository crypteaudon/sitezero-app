import Link from "next/link";

/** No session: explain how to get in. */
export function SignIn({ invalidLink }: { invalidLink?: boolean }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-surface px-6">
      <div className="max-w-md rounded-[20px] border border-line bg-white p-8 shadow-[0_8px_24px_rgba(11,27,63,.08)]">
        <h1 className="text-3xl font-extrabold tracking-tight" style={{ fontStretch: "112%" }}>
          Manage your website
        </h1>
        <p className="mt-3 text-muted">
          {invalidLink
            ? "That link didn't work. It may be old or copied only in part."
            : "Sign in to the SiteZero app and open Website from the menu, or use the private link we emailed you."}
        </p>
        <p className="mt-6 text-muted">
          Need help?{" "}
          <Link href="/contact" className="font-semibold text-electric underline underline-offset-4">
            Chat with us
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
