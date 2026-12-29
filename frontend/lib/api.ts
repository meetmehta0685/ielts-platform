import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { z } from "zod";
import { createServerSupabase } from "./supabase-server";

/** An error whose message is safe and useful to show the learner. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

type Context = { request: Request; user: User; supabase: SupabaseClient };

/** Wraps a route handler: signed-in users only, and every failure becomes `{ error }`. */
export function route(handler: (context: Context) => Promise<Response>) {
  return async (request: Request) => {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new ApiError(401, "Your session has ended. Sign in again.");
      return await handler({ request, user: data.user, supabase });
    } catch (error) {
      if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status });
      console.error(new URL(request.url).pathname, error);
      return Response.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
    }
  };
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) throw new ApiError(400, result.error.issues[0].message);
  return result.data;
}
