import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { safePath } from "@/lib/utils";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ redirect?: string | string[] }> }) {
  const next = safePath([(await searchParams).redirect].flat()[0]);
  const other = `/auth/login?redirect=${encodeURIComponent(next)}`;
  return (
    <AuthPage
      title="Start practising"
      lead="Free, with every paper open. Next we’ll ask for your target band and exam date."
      footer={
        <>
          Have an account?{" "}
          <Link href={other} className="link font-medium">
            Sign in
          </Link>
          <p className="mt-3 text-[14px]">
            By creating an account you agree to our{" "}
            <Link href="/privacy" className="link">
              privacy policy
            </Link>
            .
          </p>
        </>
      }
    >
      {/* A new learner sets up their profile first, then gets where they were going. */}
      <AuthForm signUp next={`/complete-profile?next=${encodeURIComponent(next)}`} other={other} />
    </AuthPage>
  );
}
