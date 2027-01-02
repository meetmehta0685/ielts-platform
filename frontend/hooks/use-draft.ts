import { useState, useSyncExternalStore } from "react";
import { z } from "zod";

/** Seconds left on the clock when the work was last changed. */
const left = z.number().min(0);
const answers = z.record(z.string(), z.string());

export const essayDraft = z.object({
  task: z.enum(["task1", "task2"]),
  question: z.string(),
  essay: z.string().regex(/\S/),
  left,
});
export const testDraft = z.object({ id: z.string(), answers, left });
/** A mock stopped part of the way through: the papers handed in, and the one that was open. */
export const mockDraft = z.object({
  startedAt: z.number(),
  results: z.array(z.object({ id: z.string(), band_score: z.number() }).nullable()),
  essay: z.object({ essay: z.string(), left }).optional(),
  test: testDraft.optional(),
});

const PREFIX = "draft:";
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

// A full or blocked store only costs the safety copy, never the work itself.
const attempt = <T>(action: () => T): T | null => {
  try {
    return action();
  } catch {
    return null;
  }
};

/** Work a learner hasn't handed in, kept on this device so a reload or a crash doesn't lose it. */
export function useDraft<T>(userId: string, name: string, schema: z.ZodType<T>) {
  const key = `${PREFIX}${userId}/${name}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => attempt(() => localStorage.getItem(key)),
    () => null,
  );
  const draft = raw ? (schema.safeParse(attempt(() => JSON.parse(raw))).data ?? null) : null;
  const keep = (next: T | null) => {
    attempt(() => (next ? localStorage.setItem(key, JSON.stringify(next)) : localStorage.removeItem(key)));
    listeners.forEach((listener) => listener());
  };
  /** Brings back a draft that was thrown away, unless something newer has been kept since. */
  const bringBack = (old: T) => {
    if (attempt(() => localStorage.getItem(key)) === null) keep(old);
  };
  return [draft, keep, bringBack] as const;
}

/** Tells how much of `seconds` is left now, counting from when the paper was opened. */
export function useTimeLeft(seconds: number) {
  const [opened] = useState(() => Date.now());
  return () => Math.max(0, seconds - Math.round((Date.now() - opened) / 1000));
}

/** Signing out takes the drafts with it, since the next person may share the computer. */
export const forgetDrafts = () =>
  attempt(() =>
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key)),
  );
