"use client";

import { useRef, useState } from "react";
import { markTest, type Marked } from "@/lib/client";
import { isAnswered, type Answers, type ListeningTest, type ReadingTest } from "@/lib/exam";
import { ExamFrame, type PaperProps } from "./exam-frame";
import { Questions } from "./questions";
import { SplitPane } from "./split-pane";

const heading = "mb-6 text-[26px] leading-tight font-medium";

/** A reading or listening test under exam conditions. */
export function TestPaper({
  test,
  onMarked,
  ...frame
}: PaperProps & { test: ReadingTest | ListeningTest; onMarked: (marked: Marked) => void }) {
  const [answers, setAnswers] = useState<Answers>({});
  const audio = useRef<HTMLAudioElement>(null);
  const blank = test.questions.filter((q) => !isAnswered(answers, q.id)).length;

  const questions = (
    <Questions
      questions={test.questions}
      answers={answers}
      onAnswer={(id, value) => setAnswers((current) => ({ ...current, [id]: value }))}
    />
  );

  return (
    <ExamFrame
      {...frame}
      name={"passage" in test ? "Reading" : "Listening"}
      minutes={test.minutes}
      warning={blank > 0 && `${blank} of ${test.questions.length} questions are blank and will score zero.`}
      onSubmit={async () => {
        audio.current?.pause();
        onMarked(await markTest(test, answers));
      }}
    >
      {"passage" in test ? (
        <SplitPane
          left={{
            label: "Passage",
            content: (
              <>
                <h1 className={heading}>{test.passage.title}</h1>
                <p className="leading-[1.7] whitespace-pre-wrap">{test.passage.text}</p>
              </>
            ),
          }}
          right={{ label: "Questions", content: questions }}
        />
      ) : (
        <div className="mx-auto max-w-[760px] px-5 py-8 sm:px-8 lg:py-12">
          <h1 className={heading}>{test.instructions}</h1>
          <audio ref={audio} controls src={test.audioUrl} className="mb-10 w-full" />
          {questions}
        </div>
      )}
    </ExamFrame>
  );
}
