"use client";

import { useEffect, useRef, useState } from "react";
import { useTimeLeft } from "@/hooks/use-draft";
import { mark } from "@/lib/client";
import { countWords, plural } from "@/lib/utils";
import { MIN_ESSAY_WORDS, PAPERS, type WritingTask } from "@/lib/writing";
import { ExamFrame, type PaperProps } from "./exam-frame";
import { SplitPane } from "./split-pane";

type EssayProps = PaperProps & {
  task: WritingTask;
  question: string;
  /** An essay begun earlier, and the seconds it had left. */
  begun?: { essay: string; left: number };
  /** Keeps the essay as it grows, or forgets it once it is handed in. */
  onKeep?: (draft: { essay: string; left: number } | null) => void;
};

/** One writing task under exam conditions. In practice it can be started again, with a new clock. */
export function EssayPaper(props: EssayProps) {
  const [attempt, setAttempt] = useState(0);
  return (
    <Essay
      key={attempt}
      {...props}
      begun={attempt === 0 ? props.begun : undefined}
      onRestart={props.onSkip ? undefined : () => setAttempt(attempt + 1)}
    />
  );
}

function Essay({ task, question, begun, onKeep, onMarked, ...frame }: EssayProps & { onRestart?: () => void }) {
  const [essay, setEssay] = useState(begun?.essay ?? "");
  const [shown, setShown] = useState<"left" | "right">("left");
  const { name, minutes, minWords, intro, outro } = PAPERS[task];
  const words = countWords(essay);
  const left = useTimeLeft(begun?.left ?? minutes * 60);
  const write = (text: string) => {
    setEssay(text);
    onKeep?.(text.trim() ? { essay: text, left: left() } : null);
  };
  const field = useRef<HTMLTextAreaElement>(null);
  // Ready to write at a desk. On a touch screen the keyboard would cover the question.
  useEffect(() => {
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) field.current?.focus();
  }, []);

  return (
    <ExamFrame
      {...frame}
      name={`Writing ${name}`}
      minutes={minutes}
      startAt={begun?.left}
      keeps={Boolean(onKeep) && words > 0}
      onMarked={(marked) => {
        onKeep?.(null);
        onMarked(marked);
      }}
      unmarkable={words < MIN_ESSAY_WORDS && `You have ${plural(words, "word")}. Marking needs at least ${MIN_ESSAY_WORDS}.`}
      warning={words < minWords && `You have ${words} of at least ${minWords} words. Short answers lose marks.`}
      onSubmit={() => mark("/api/writing", { task_type: task, prompt: question, essay })}
      footer={<WordTrack words={words} minimum={minWords} />}
    >
      <SplitPane
        shown={shown}
        onShow={setShown}
        left={{
          label: "Question",
          content: (
            <>
              <p className="text-[15px] leading-snug text-soft">{intro}</p>
              <h2 className="paper-text my-5 text-(length:--exam-size) font-medium wrap-anywhere whitespace-pre-wrap">{question}</h2>
              <p className="text-[15px] leading-snug text-soft">{outro}</p>
            </>
          ),
        }}
        right={{
          label: "Your answer",
          content: (
            <textarea
              ref={field}
              aria-label="Your answer"
              value={essay}
              onChange={(event) => write(event.target.value)}
              placeholder="Start writing here…"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              maxLength={20_000}
              className="paper-text min-h-[280px] w-full flex-1 resize-none bg-transparent text-(length:--exam-size) outline-none"
            />
          ),
        }}
      />
    </ExamFrame>
  );
}

/** The word count, with a line that fills until the minimum is met. */
function WordTrack({ words, minimum }: { words: number; minimum: number }) {
  return (
    <div className="flex h-14 items-center gap-5 px-5">
      <span aria-hidden className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-wash-strong">
        <span
          className="block h-full origin-left rounded-full bg-tone transition-transform duration-300"
          style={{ transform: `scaleX(${Math.min(1, words / minimum)})` }}
        />
      </span>
      <p className="shrink-0 text-[15px] text-soft tabular-nums">
        <span className="font-semibold text-ink">{words}</span>
        {words < minimum ? ` of ${minimum} words` : " words, enough to hand in"}
      </p>
    </div>
  );
}
