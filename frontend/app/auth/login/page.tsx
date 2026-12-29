import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { safePath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

type Search = { redirect?: string | string[]; error?: string };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { redirect, error } = await searchParams;
  return (
    <AuthPage
      title="Sign in to keep practising"
      lead="Your marked essays, speaking feedback and study plan are where you left them."
      footer={
        <>
          New here?{" "}
          <Link href="/auth/signup" className="link font-medium">
            Create an account
          </Link>
        </>
      }
    >
      <AuthForm
        next={safePath([redirect].flat()[0])}
        notice={error && "That link didn't sign you in. If you have just confirmed your email, sign in here."}
      />
    </AuthPage>
  );
}
