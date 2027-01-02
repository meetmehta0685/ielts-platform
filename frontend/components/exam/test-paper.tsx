"use client";

import { useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useTimeLeft } from "@/hooks/use-draft";
import { markTest } from "@/lib/client";
import { isAnswered, type Answers, type ListeningTest, type ReadingTest } from "@/lib/exam";
import { plural } from "@/lib/utils";
import { ExamFrame, type PaperProps } from "./exam-frame";
import { questionId, Questions, QuestionStrip } from "./questions";
import { Recording } from "./recording";
import { SplitPane } from "./split-pane";

type TestProps = PaperProps & {
  test: ReadingTest | ListeningTest;
  /** Answers given earlier, and the seconds that were left. */
  begun?: { answers: Answers; left: number };
  /** Keeps the answers as they are given, or forgets them once they are handed in. */
  onKeep?: (draft: { answers: Answers; left: number } | null) => void;
};

/** A reading or listening test under exam conditions. */
export function TestPaper(props: TestProps) {
  const [attempt, setAttempt] = useState(0);
  return (
    <Test
      key={attempt}
      {...props}
      begun={attempt === 0 ? props.begun : undefined}
      onRestart={props.onSkip ? undefined : () => setAttempt(attempt + 1)}
    />
  );
}

function Test({ test, begun, onKeep, onMarked, ...frame }: TestProps & { onRestart?: () => void }) {
  const [answers, setAnswers] = useState<Answers>(begun?.answers ?? {});
  const left = useTimeLeft(begun?.left ?? test.minutes * 60);
  const answer = (id: number, value: string) => {
    const next = { ...answers, [id]: value };
    setAnswers(next);
    onKeep?.({ answers: next, left: left() });
  };
  const [shown, setShown] = useState<"left" | "right">("left");
  const audio = useRef<HTMLAudioElement>(null);
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const blank = test.questions.filter((q) => !isAnswered(answers, q.id)).length;

  const go = (id: number) => {
    setShown("right");
    // After the phone layout has switched to the questions.
    requestAnimationFrame(() => {
      const question = document.getElementById(questionId(id));
      question?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
      question?.querySelector<HTMLInputElement>("input:checked, input")?.focus({ preventScroll: true });
    });
  };

  const questions = <Questions questions={test.questions} answers={answers} onAnswer={answer} />;

  return (
    <ExamFrame
      {...frame}
      name={"passage" in test ? "Reading" : "Listening"}
      minutes={test.minutes}
      startAt={begun?.left}
      keeps={Boolean(onKeep) && blank < test.questions.length}
      unmarkable={blank === test.questions.length && "You haven’t answered anything, so there is nothing to mark. One answer is enough."}
      onMarked={(marked) => {
        onKeep?.(null);
        onMarked(marked);
      }}
      warning={blank > 0 && `${plural(blank, "question")} ${blank === 1 ? "is" : "are"} blank. A blank scores nothing, a guess might.`}
      onSubmit={async () => {
        audio.current?.pause();
        return markTest(test, answers);
      }}
      footer={<QuestionStrip questions={test.questions} answers={answers} onGo={go} />}
    >
      {"passage" in test ? (
        <SplitPane
          shown={shown}
          onShow={setShown}
          left={{
            label: "Passage",
            content: (
              <>
                <h2 className="title mb-5 text-[26px]">{test.passage.title}</h2>
                <p className="paper-text text-(length:--exam-size) whitespace-pre-wrap">{test.passage.text}</p>
              </>
            ),
          }}
          right={{ label: "Questions", content: questions }}
        />
      ) : (
        <div className="mx-auto max-w-[760px] px-5 pb-7 sm:px-8">
          <div className="sticky top-0 z-10 -mx-5 bg-page px-5 pt-5 pb-4 sm:-mx-8 sm:px-8 lg:pt-8">
            <Recording src={test.audioUrl} peaks={test.peaks} audio={audio} />
          </div>
          <p className="paper-text mt-2 mb-7 text-(length:--exam-size)">{test.instructions}</p>
          {questions}
        </div>
      )}
    </ExamFrame>
  );
}
