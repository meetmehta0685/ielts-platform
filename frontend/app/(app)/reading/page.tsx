import type { Metadata } from "next";
import { PracticeTest } from "@/components/exam/practice-test";
import { pickReadingTest } from "@/lib/tests";

export const metadata: Metadata = { title: "Reading" };

export default function ReadingPage() {
  return <PracticeTest test={pickReadingTest()} />;
}
