import type { Metadata } from "next";
import { findMocks } from "@/lib/mocks";
import { loadBest, loadRecords, loadTarget } from "@/lib/records";
import { displayName, requireUser } from "@/lib/supabase-server";
import { freshFirst, listeningPapers, readingPapers } from "@/lib/tests";
import { MockTest } from "./mock-test";

export const metadata: Metadata = { title: "Full mock" };

export default async function MockPage() {
  const { user, supabase } = await requireUser();
  const [records, heard, read, target] = await Promise.all([
    loadRecords(supabase),
    loadBest("listening_attempts"),
    loadBest("reading_attempts"),
    loadTarget(),
  ]);
  return (
    <MockTest
      listening={freshFirst(listeningPapers(), Object.keys(heard))[0]}
      reading={freshFirst(readingPapers(), Object.keys(read))[0]}
      name={displayName(user)}
      target={target}
      userId={user.id}
      last={findMocks(records)[0]}
    />
  );
}
