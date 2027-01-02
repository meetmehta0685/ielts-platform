import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const isPublic = (path: string) => path === "/" || path === "/privacy" || path.startsWith("/auth/");

/** The pages that need an account, by the first part of their address. */
const SIGNED_IN = [
  "dashboard",
  "listening",
  "reading",
  "writing",
  "speaking",
  "simulator",
  "planner",
  "records",
  "chat",
  "complete-profile",
];

/** Refreshes the session cookie before a page renders, and sends signed-out visitors to the login page. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  if (!data.user && !isPublic(pathname)) {
    // Signing in would not help with an address that leads nowhere.
    if (!SIGNED_IN.includes(pathname.split("/")[1])) return NextResponse.rewrite(new URL("/nowhere", request.url));
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("redirect", pathname + search);
    return NextResponse.redirect(loginUrl);
  }
  return response;
}

export const config = {
  // API routes check the session themselves and answer with JSON.
  matcher: ["/((?!api/|_next/|.*\\.(?:svg|mp3)$).*)"],
};
