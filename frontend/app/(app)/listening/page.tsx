import type { Metadata } from "next";
import { PracticeTest } from "@/components/exam/practice-test";
import { requireUser } from "@/lib/supabase-server";
import { pickListeningTest } from "@/lib/tests";

export const metadata: Metadata = { title: "Listening" };

export default async function ListeningPage() {
  await requireUser();
  return <PracticeTest test={pickListeningTest()} />;
}
