import { fresh } from "./fresh";
import type { Answers, ListeningTest, ReadingTest } from "./exam";

export const OFFLINE = "We couldn’t reach the server. Check your connection and try again.";

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Try again.");

/** POSTs JSON (or a form) to one of our API routes and throws the route's own message when it fails. */
export async function post(path: string, body: unknown = {}, signal?: AbortSignal): Promise<Response> {
  const isForm = body instanceof FormData;
  const response = await fetch(path, {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
    signal,
  }).catch((error) => {
    throw signal?.aborted ? error : new Error(OFFLINE);
  });
  if (response.ok) return response;
  const failure = await response.json().catch(() => null);
  throw new Error(failure?.error ?? `The server answered with an error (${response.status}). Try again.`);
}

/** A saved, marked attempt. */
export type Marked = { id: string; band_score: number };

export const mark = async (path: "/api/writing" | "/api/speaking" | "/api/tests", body: unknown): Promise<Marked> => {
  const marked: Marked = await (await post(path, body)).json();
  fresh.add(marked.id);
  return marked;
};

export const markTest = (test: ReadingTest | ListeningTest, answers: Answers) =>
  mark("/api/tests", { module: "passage" in test ? "reading" : "listening", test_id: test.id, answers });
