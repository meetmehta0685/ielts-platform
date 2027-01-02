import type { Metadata } from "next";
import Link from "next/link";
import { redirect as goTo } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { getUser } from "@/lib/supabase-server";
import { safePath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

type Search = { redirect?: string | string[]; error?: string };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { redirect, error } = await searchParams;
  const next = safePath([redirect].flat()[0]);
  if (await getUser()) goTo(next);
  const other = `/auth/signup?redirect=${encodeURIComponent(next)}`;
  return (
    <AuthPage
      title="Sign in"
      lead="Your papers, bands and plan are where you left them."
      footer={
        <>
          No account?{" "}
          <Link href={other} className="link font-medium">
            Make one, it’s free
          </Link>
        </>
      }
    >
      <AuthForm
        next={next}
        other={other}
        notice={error && "That link didn’t sign you in. If you have just confirmed your email, sign in here."}
      />
    </AuthPage>
  );
}
