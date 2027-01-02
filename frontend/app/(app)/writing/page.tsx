import type { Metadata } from "next";
import { loadBestEssay, loadTarget } from "@/lib/records";
import { requireUser } from "@/lib/supabase-server";
import { WritingPractice } from "./writing-practice";

export const metadata: Metadata = { title: "Writing" };

export default async function WritingPage({ searchParams }: { searchParams: Promise<{ task?: string }> }) {
  const [{ user }, best, target, { task }] = await Promise.all([requireUser(), loadBestEssay(), loadTarget(), searchParams]);
  return <WritingPractice key={task} userId={user.id} standing={{ best, target }} initialTask={task === "task1" ? "task1" : "task2"} />;
}
