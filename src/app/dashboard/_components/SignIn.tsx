import Link from "next/link";
import { LoginForm } from "@/app/login/LoginForm";
import { Wordmark } from "@/app/Wordmark";

/** Customer sign-in: shown at /login and on any dashboard page without a session. */
export function SignIn({ notice }: { notice?: "invalid" | "expired" }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-surface px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 inline-block">
          <Wordmark />
        </Link>
        <div className="rounded-[20px] border border-line bg-white p-7 shadow-[0_8px_24px_rgba(11,27,63,.08)]">
          <h1 className="text-3xl font-extrabold tracking-tight" style={{ fontStretch: "112%" }}>
            Sign in
          </h1>
          <p className="mt-2 text-muted">Enter the email you signed up with. We&apos;ll send a link that opens your dashboard. No password needed.</p>
          {notice && (
            <p className="mt-4 rounded-xl bg-[#FDF1E3] p-3 text-sm font-semibold text-warning">
              {notice === "expired" ? "That sign-in link expired. Ask for a new one below." : "That link didn't work. It may be old or copied only in part. Ask for a new one below."}
            </p>
          )}
          <LoginForm />
        </div>
        <p className="mt-5 text-center text-sm text-muted">
          Replying to texts from customers?{" "}
          <a href="https://app.mysitezero.com" className="font-semibold text-electric underline underline-offset-4">
            Open the messaging app
          </a>
        </p>
        <p className="mt-2 text-center text-sm text-muted">
          Need help?{" "}
          <Link href="/contact" className="font-semibold text-electric underline underline-offset-4">
            Contact us
          </Link>
        </p>
      </div>
    </div>
  );
}
