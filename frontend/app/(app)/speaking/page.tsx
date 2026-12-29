import type { Metadata } from "next";
import { SPEAKING_PARTS } from "@/lib/speaking";
import { SpeakingPractice } from "./speaking-practice";

export const metadata: Metadata = { title: "Speaking" };

export default async function SpeakingPage({ searchParams }: { searchParams: Promise<{ part?: string }> }) {
  const { part } = await searchParams;
  const current = SPEAKING_PARTS.find((p) => String(p.part) === part) ?? SPEAKING_PARTS[0];
  return <SpeakingPractice key={current.part} part={current} />;
}
