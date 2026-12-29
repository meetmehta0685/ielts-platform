import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** 3547 -> "59:07". */
export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Dates are read in UTC everywhere, so the server and the browser always render the same day. */
export const formatDate = (date: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Date(date).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });

/** A same-site path to send someone to after sign-in; anything else becomes the dashboard. */
export function safePath(path: string | null | undefined): string {
  const base = "http://internal";
  if (!path?.startsWith("/") || !URL.canParse(path, base)) return "/dashboard";
  const url = new URL(path, base);
  // "/.//evil.com" resolves to the pathname "//evil.com", which a browser would read as another host.
  return url.origin === base && !url.pathname.startsWith("//") ? url.pathname + url.search : "/dashboard";
}
