import type { Metadata } from "next";
import { displayName, requireUser } from "@/lib/supabase-server";
import { pickListeningTest, pickReadingTest } from "@/lib/tests";
import { MockTest } from "./mock-test";

export const metadata: Metadata = { title: "Full mock test" };

export default async function SimulatorPage() {
  const { user } = await requireUser();
  return <MockTest listening={pickListeningTest()} reading={pickReadingTest()} name={displayName(user)} />;
}
