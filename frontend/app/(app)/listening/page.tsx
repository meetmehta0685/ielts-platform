import type { Metadata } from "next";
import { PracticeTest } from "@/components/exam/practice-test";
import { pickListeningTest } from "@/lib/tests";

export const metadata: Metadata = { title: "Listening" };

export default function ListeningPage() {
  return <PracticeTest test={pickListeningTest()} />;
}
