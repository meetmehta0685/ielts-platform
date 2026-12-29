import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { safePath } from "@/lib/utils";

/** Where Google sign-in and email confirmation links land: swaps the one-time code for a session. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const cookieStore = await cookies();
  const next = cookieStore.get("next-path")?.value;
  cookieStore.delete({ name: "next-path", path: "/auth/callback" });

  const supabase = await createServerSupabase();
  const { error } = code ? await supabase.auth.exchangeCodeForSession(code) : { error: "No code" };
  if (error) {
    console.error("[Auth callback]", error);
    return NextResponse.redirect(new URL("/auth/login?error=callback", request.url));
  }
  return NextResponse.redirect(new URL(safePath(next), request.url));
}
