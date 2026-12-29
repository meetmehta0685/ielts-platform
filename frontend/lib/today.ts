import "server-only";
import { headers } from "next/headers";

/** Today's date where the learner is, as YYYY-MM-DD. Vercel supplies their time zone; elsewhere it is UTC. */
export async function today(): Promise<string> {
  const timeZone = (await headers()).get("x-vercel-ip-timezone") ?? "UTC";
  return new Date().toLocaleDateString("en-CA", { timeZone });
}
