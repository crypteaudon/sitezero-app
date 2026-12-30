import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { brand } from "../brand-font";
import { SignIn } from "../dashboard/_components/SignIn";

export const metadata: Metadata = {
  title: "Sign in | SiteZero",
  description: "Sign in to manage your SiteZero website.",
  robots: { index: false, follow: true },
};

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className={`${brand.variable} font-brand text-navy`}>
      <Suspense fallback={<SignIn />}>
        <Body {...props} />
      </Suspense>
    </div>
  );
}

async function Body({ searchParams }: PageProps<"/login">) {
  if (await getSession()) redirect("/dashboard");
  const sp = await searchParams;
  return <SignIn notice={sp.link === "expired" ? "expired" : undefined} />;
}
