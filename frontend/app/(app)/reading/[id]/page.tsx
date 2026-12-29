import type { Metadata } from "next";
import { TestResult } from "@/components/results/test-result";

export const metadata: Metadata = { title: "Reading result" };

export default async function ReadingResultPage({ params }: { params: Promise<{ id: string }> }) {
  return <TestResult module="reading" id={(await params).id} />;
}
