import type { Metadata } from "next";
import { WritingPractice } from "./writing-practice";

export const metadata: Metadata = { title: "Writing" };

export default function WritingPage() {
  return <WritingPractice />;
}
