"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { OFFLINE } from "@/lib/client";
import { supabase } from "@/lib/supabase";

const callbackUrl = () => `${window.location.origin}/auth/callback`;

/** The address just typed, for the other form when that is the one they needed. Never put in a link, where it would be logged. */
let carriedEmail = "";

/** What is missing from a field, in our words instead of the browser's bubble. */
function complaint({ name, validity }: HTMLInputElement) {
  if (name === "name") return "Enter your name.";
  if (name === "email") return validity.valueMissing ? "Enter your email address." : "That email address doesn’t look right.";
  return validity.valueMissing ? "Enter your password." : "Your password needs at least 8 characters.";
}

/** Email and Google sign-in, or sign-up when `signUp` is set. Both end at `next`; `other` is the other form's address. */
export function AuthForm({ signUp = false, next, other, notice }: { signUp?: boolean; next: string; other: string; notice?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<ReactNode>(notice);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setBusy(true);
    setMessage(undefined);

    const { data, error } = signUp
      ? await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: String(form.get("name")).trim() }, emailRedirectTo: callbackUrl() },
        })
      : await supabase.auth.signInWithPassword({ email, password });

    if (data.session) {
      router.push(next);
      router.refresh();
      return;
    }
    setBusy(false);
    if (error?.code === "user_already_exists") {
      carriedEmail = email;
      return setMessage(
        <>
          You already have an account with this email.{" "}
          <Link href={other} className="link">
            Sign in instead
          </Link>
        </>,
      );
    }
    setMessage(
      error?.code === "invalid_credentials"
        ? "That email and password don’t match."
        : error?.name === "AuthRetryableFetchError"
          ? OFFLINE
          : (error?.message ?? "Check your email for a link to confirm your address. If you already have an account, sign in instead."),
    );
  };

  const continueWithGoogle = async () => {
    setBusy(true);
    document.cookie = `next-path=${encodeURIComponent(next)}; path=/auth/callback; max-age=600; samesite=lax`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (error) {
      setMessage(error.message);
      setBusy(false);
    }
  };

  return (
    <>
      <form
        onSubmit={submit}
        onInvalid={(event) => {
          event.preventDefault();
          // Every field that is wrong says so. The first is the one to put right.
          const first = event.currentTarget.querySelector<HTMLInputElement>("input:invalid");
          if (event.target !== first) return;
          first.focus();
          setMessage(complaint(first));
        }}
        className="flex flex-col gap-5"
      >
        {signUp && (
          <Field label="Your name">
            <Input name="name" autoComplete="name" required pattern=".*\S.*" title="Enter your name" />
          </Field>
        )}
        <Field label="Email">
          <Input
            name="email"
            defaultValue={carriedEmail}
            type="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="you@example.com"
            required
          />
        </Field>
        <Field label="Password" hint={signUp ? "At least 8 characters." : undefined}>
          <Input
            name="password"
            type="password"
            autoComplete={signUp ? "new-password" : "current-password"}
            minLength={signUp ? 8 : undefined}
            required
          />
        </Field>
        {message && (
          <p role="alert" className="animate-settle rounded-cell bg-accent-tint px-3.5 py-2.5 text-[15px] leading-snug font-medium">
            {message}
          </p>
        )}
        <Button type="submit" size="lg" disabled={busy} className="mt-1">
          {busy ? "One moment…" : signUp ? "Create account" : "Sign in"}
        </Button>
      </form>

      <div
        aria-hidden
        className="my-6 flex items-center gap-3 text-[14px] text-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line"
      >
        or
      </div>

      <Button variant="secondary" size="lg" className="w-full text-[16px]" disabled={busy} onClick={continueWithGoogle}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            fill="#EA4335"
          />
        </svg>
        Continue with Google
      </Button>
    </>
  );
}
