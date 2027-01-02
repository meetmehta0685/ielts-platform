import type { Metadata } from "next";
import { PracticeTest } from "@/components/exam/practice-test";
import { loadBest, loadTarget } from "@/lib/records";
import { requireUser } from "@/lib/supabase-server";
import { freshFirst, readingPapers } from "@/lib/tests";

export const metadata: Metadata = { title: "Reading" };

export default async function ReadingPage({ searchParams }: { searchParams: Promise<{ paper?: string }> }) {
  const { paper } = await searchParams;
  const [{ user }, target, best] = await Promise.all([requireUser(), loadTarget(), loadBest("reading_attempts")]);
  return (
    <PracticeTest
      key={paper}
      chosen={paper}
      userId={user.id}
      papers={freshFirst(readingPapers(), Object.keys(best))}
      best={best}
      target={target}
    />
  );
}
