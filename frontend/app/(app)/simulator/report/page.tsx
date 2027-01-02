import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MODULES } from "@/lib/bands";
import { loadAttempt, loadTarget } from "@/lib/records";
import { displayName, requireUser } from "@/lib/supabase-server";
import { TEST_TABLES } from "@/lib/tests";
import { MockReport, type ReportedPaper } from "../mock-report";

export const metadata: Metadata = { title: "Mock report" };

const TABLES = {
  Listening: TEST_TABLES.listening,
  Reading: TEST_TABLES.reading,
  Writing: "writing_submissions",
  Speaking: "speaking_submissions",
} as const;

/** A finished mock. Its address names the four saved results, so it can be reopened, kept or reloaded. */
export default async function MockReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ids = await searchParams;
  const [{ user }, target, results] = await Promise.all([
    requireUser(),
    loadTarget(),
    Promise.all(
      MODULES.map((module) => {
        const id = ids[module.toLowerCase()];
        return typeof id === "string" ? loadAttempt<ReportedPaper>(TABLES[module], id) : null;
      }),
    ),
  ]);
  if (results.every((result) => !result)) redirect("/simulator");
  const sat = results
    .flatMap((result) => result?.created_at ?? [])
    .sort()
    .at(-1);
  return <MockReport name={displayName(user)} target={target} results={results} sat={sat} />;
}
