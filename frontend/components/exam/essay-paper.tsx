"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/input";
import { mark, type Marked } from "@/lib/client";
import { countWords } from "@/lib/utils";
import { PAPERS, type WritingTask } from "@/lib/writing";
import { ExamFrame, type PaperProps } from "./exam-frame";
import { SplitPane } from "./split-pane";

/** One writing task under exam conditions. */
export function EssayPaper({
  task,
  question,
  onMarked,
  ...frame
}: PaperProps & { task: WritingTask; question: string; onMarked: (marked: Marked) => void }) {
  const [essay, setEssay] = useState("");
  const { name, minutes, minWords, intro, outro } = PAPERS[task];
  const words = countWords(essay);

  return (
    <ExamFrame
      {...frame}
      name={`Writing ${name}`}
      minutes={minutes}
      warning={
        words < minWords && `You have written ${words} of at least ${minWords} words. Short answers lose marks.`
      }
      onSubmit={async () => onMarked(await mark("/api/writing", { task_type: task, prompt: question, essay }))}
    >
      <SplitPane
        left={{
          label: "Question",
          content: (
            <>
              <p className="text-soft">{intro}</p>
              <h1 className="my-6 border-y py-5 leading-[1.7] whitespace-pre-wrap">{question}</h1>
              <p className="text-soft">{outro}</p>
            </>
          ),
        }}
        right={{
          label: "Your answer",
          content: (
            <label className="flex h-full flex-col gap-3">
              <span className="flex items-baseline justify-between text-[15px] font-semibold">
                Your answer
                <span className="text-sm font-normal text-soft tabular-nums">
                  {words} of {minWords} words
                </span>
              </span>
              <Textarea
                value={essay}
                onChange={(event) => setEssay(event.target.value)}
                placeholder="Start writing here"
                spellCheck={false}
                className="min-h-[320px] flex-1 resize-none p-4 text-[1em] leading-[1.7]"
              />
            </label>
          ),
        }}
      />
    </ExamFrame>
  );
}
