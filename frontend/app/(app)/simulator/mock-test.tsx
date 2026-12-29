"use client";

import { useState } from "react";
import { EssayPaper } from "@/components/exam/essay-paper";
import { TestPaper } from "@/components/exam/test-paper";
import { ModuleName, Page, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { MODULES, type Module } from "@/lib/bands";
import type { Marked } from "@/lib/client";
import type { ListeningTest, ReadingTest } from "@/lib/exam";
import { INTERVIEW_MINUTES } from "@/lib/speaking";
import { MOCK_ESSAY_QUESTION, PAPERS } from "@/lib/writing";
import { InterviewPaper } from "./interview-paper";
import { MockReport } from "./mock-report";

/** All four papers in one sitting. Each is marked and saved as it is submitted, then the next one opens. */
export function MockTest({
  listening,
  reading,
  name,
}: {
  listening: ListeningTest;
  reading: ReadingTest;
  name: string;
}) {
  const [started, setStarted] = useState(false);
  /** One entry per finished paper, in exam order; null for a paper left unmarked. */
  const [results, setResults] = useState<(Marked | null)[]>([]);

  const plan: Record<Module, { content: string; minutes: number }> = {
    Listening: { content: `${listening.questions.length} questions: ${listening.title}`, minutes: listening.minutes },
    Reading: { content: `${reading.questions.length} questions: ${reading.title}`, minutes: reading.minutes },
    Writing: { content: `A Task 2 essay of at least ${PAPERS.task2.minWords} words`, minutes: PAPERS.task2.minutes },
    Speaking: { content: "A live interview with the AI examiner, Parts 1 to 3", minutes: INTERVIEW_MINUTES },
  };

  if (!started) {
    const total = MODULES.reduce((sum, module) => sum + plan[module].minutes, 0);
    return (
      <Page
        title={`Four papers, ${Math.floor(total / 60)} hours ${total % 60} minutes.`}
        lead="Listening, Reading, Writing and Speaking in one sitting, in the order of the real test."
        actions={
          <Button variant="accent" size="lg" onClick={() => setStarted(true)}>
            Start the mock
          </Button>
        }
      >
        <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
          <Panel title="The order of the day" className="lg:col-span-8">
            <ol className="divide-y text-[15px]">
              {MODULES.map((module) => (
                <li key={module} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-4 sm:grid-cols-[120px_1fr_auto]">
                  <span className="font-medium">
                    <ModuleName module={module} />
                  </span>
                  <span className="col-span-2 row-start-2 text-soft sm:col-span-1 sm:row-start-auto">
                    {plan[module].content}
                  </span>
                  <span className="tabular-nums">{plan[module].minutes} min</span>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Before you start" className="lg:col-span-4">
            <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] marker:text-soft">
              <li>Each paper has its own clock. When it runs out, your answers are submitted.</li>
              <li>Each paper is saved to your results as soon as it is marked.</li>
              <li>Speaking needs a microphone. The camera is optional.</li>
            </ul>
          </Panel>
        </div>
      </Page>
    );
  }

  const finish = (result: Marked | null) => setResults((finished) => [...finished, result]);
  const frame = {
    context: `Full mock, paper ${results.length + 1} of ${MODULES.length}`,
    onMarked: finish,
    onSkip: () => finish(null),
  };
  switch (MODULES[results.length]) {
    case "Listening":
      return <TestPaper key="listening" test={listening} {...frame} />;
    case "Reading":
      return <TestPaper key="reading" test={reading} {...frame} />;
    case "Writing":
      return <EssayPaper task="task2" question={MOCK_ESSAY_QUESTION} {...frame} />;
    case "Speaking":
      return <InterviewPaper {...frame} />;
    default:
      return <MockReport name={name} results={results} />;
  }
}
