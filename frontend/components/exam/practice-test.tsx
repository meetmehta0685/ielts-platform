"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Page, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import type { ListeningTest, ReadingTest } from "@/lib/exam";
import { TestPaper } from "./test-paper";

/** The page before a practice test, then the test itself, then on to its result. */
export function PracticeTest({ test }: { test: ReadingTest | ListeningTest }) {
  const router = useRouter();
  const [started, setStarted] = useState(false);
  const isReading = "passage" in test;

  if (started) {
    return (
      <TestPaper
        test={test}
        context={test.title}
        onMarked={({ id }) => router.push(`/${isReading ? "reading" : "listening"}/${id}`)}
      />
    );
  }
  return (
    <Page
      title={`One ${isReading ? "passage" : "recording"}, ${test.questions.length} questions, ${test.minutes} minutes.`}
      lead={test.title}
      actions={
        <Button variant="accent" size="lg" onClick={() => setStarted(true)}>
          Start the test
        </Button>
      }
    >
      <Panel title="Before you start" className="max-w-[760px]">
        <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] marker:text-soft">
          {isReading ? (
            <li>The passage and the questions sit side by side, as in the computer-delivered test.</li>
          ) : (
            <>
              <li>Have your headphones on, and read the questions before you press play.</li>
              <li>In the real test the recording plays once. Here you can pause and go back.</li>
            </>
          )}
          <li>Spelling counts on typed answers.</li>
          <li>You can change any answer until you submit. When the time runs out, your answers are submitted for you.</li>
        </ul>
      </Panel>
    </Page>
  );
}
