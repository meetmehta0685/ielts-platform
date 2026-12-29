import type { Metadata } from "next";
import { TestResult } from "@/components/results/test-result";

export const metadata: Metadata = { title: "Listening result" };

export default async function ListeningResultPage({ params }: { params: Promise<{ id: string }> }) {
  return <TestResult module="listening" id={(await params).id} />;
}
