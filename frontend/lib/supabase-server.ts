import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";

/** A client that acts as the signed-in user, so row level security scopes every query. */
export async function createServerSupabase() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components can't set cookies; the proxy has already refreshed the session for them.
        }
      },
    },
  });
}

/** The verified user for this request, or null. */
export const getUser = cache(async () => {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

/** For signed-in pages. The proxy sends signed-out visitors to the login page before this runs. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/auth/login");
  return { user, supabase: await createServerSupabase() };
}

export const displayName = (user: User): string =>
  user.user_metadata.full_name?.trim() || user.email?.split("@")[0] || "Candidate";
