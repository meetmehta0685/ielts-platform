import type { Metadata } from "next";
import { PracticeTest } from "@/components/exam/practice-test";
import { requireUser } from "@/lib/supabase-server";
import { pickReadingTest } from "@/lib/tests";

export const metadata: Metadata = { title: "Reading" };

export default async function ReadingPage() {
  await requireUser();
  return <PracticeTest test={pickReadingTest()} />;
}
