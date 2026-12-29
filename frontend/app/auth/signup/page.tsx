import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <AuthPage
      title="Create your practice account"
      lead="Set a target band and an exam date next, and we'll plan your weeks around them."
      footer={
        <>
          Already practising here?{" "}
          <Link href="/auth/login" className="link font-medium">
            Sign in
          </Link>
          <p className="mt-3 text-[13px]">
            By creating an account you agree to our{" "}
            <Link href="/privacy" className="link">
              privacy policy
            </Link>
            .
          </p>
        </>
      }
    >
      {/* The dashboard sends new learners on to set up their profile. */}
      <AuthForm signUp next="/dashboard" />
    </AuthPage>
  );
}
