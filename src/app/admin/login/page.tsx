import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { LoginForm } from "./LoginForm";

export default function AdminLogin(props: PageProps<"/admin/login">) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-12">
      <p className="text-xl font-extrabold tracking-tight">
        SiteZero <span className="text-electric">admin</span>
      </p>
      <div className="rounded-2xl border border-line bg-white p-6">
        <h1 className="text-2xl font-extrabold">Sign in</h1>
        <p className="mt-1 text-muted">We&apos;ll email you a sign-in link. Only team addresses get one.</p>
        <Suspense>
          <Body {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function Body({ searchParams }: PageProps<"/admin/login">) {
  if (await getAdmin()) redirect("/admin");
  const sp = await searchParams;
  return (
    <>
      {sp.link === "expired" && <p className="mt-4 rounded-xl bg-[#FDF1E3] p-3 text-sm font-semibold text-warning">That link expired or was already replaced. Ask for a new one.</p>}
      <LoginForm />
    </>
  );
}
