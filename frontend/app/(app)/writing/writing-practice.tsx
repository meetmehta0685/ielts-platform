"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Cover, Reveal, type Standing } from "@/components/exam/cover";
import { EssayPaper } from "@/components/exam/essay-paper";
import { timeLeft, UnderWay } from "@/components/exam/under-way";
import { Dot } from "@/components/dot";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { Textarea } from "@/components/ui/input";
import { essayDraft, useDraft } from "@/hooks/use-draft";
import { cn, countWords, plural } from "@/lib/utils";
import { PAPERS, type WritingTask } from "@/lib/writing";

const MIN_QUESTION = 10;

/** Choose a task and a question on the cover, then write it under exam conditions. */
export function WritingPractice({ userId, initialTask, standing }: { userId: string; initialTask: WritingTask; standing: Standing }) {
  const router = useRouter();
  const [task, setTask] = useState(initialTask);
  /** The place of a printed question in the list, or the learner's own. */
  const [picked, setPicked] = useState<number | "own">(0);
  const [own, setOwn] = useState("");
  const [missing, setMissing] = useState(false);
  const [draft, keep, bringBack] = useDraft(userId, "essay", essayDraft);
  /** The kept essay being carried on with, rather than a new one. */
  const [resumed, setResumed] = useState<typeof draft>(null);
  const paper = PAPERS[task];
  const question = picked === "own" ? own.trim() : paper.questions[picked];

  const chooseTask = (next: WritingTask) => {
    setTask(next);
    if (picked !== "own") setPicked(0);
    window.history.replaceState(null, "", `/writing?task=${next}`);
  };

  return (
    <Reveal
      paper={
        <EssayPaper
          task={resumed?.task ?? task}
          question={resumed?.question ?? question}
          begun={resumed ?? undefined}
          onKeep={(begun) => keep(begun && { task: resumed?.task ?? task, question: resumed?.question ?? question, ...begun })}
          context="Practice"
          onMarked={({ id }) => router.replace(`/writing/${id}`)}
        />
      }
      cover={(open) => (
        <Cover
          standing={standing}
          title="Writing"
          facts={[`${paper.minutes} minutes`, `at least ${paper.minWords} words`, "marked on four criteria"]}
          notes={[
            "There is no spellchecker, as in the real test.",
            `Anything under ${paper.minWords} words loses marks, and under 50 can’t be marked at all.`,
            "The clock starts when you open the paper. When it runs out, your answer is handed in for you.",
          ]}
          action={
            <Button
              size="lg"
              variant={draft ? "secondary" : "primary"}
              onClick={() => {
                if (question.length >= MIN_QUESTION) return open();
                setMissing(true);
                document.getElementById("own-question")?.focus();
              }}
            >
              {draft ? "Start a new one" : "Open the paper"}
            </Button>
          }
        >
          {draft && (
            <UnderWay
              title="You have an essay under way"
              detail={`${PAPERS[draft.task].name}, ${plural(countWords(draft.essay), "word")}, ${timeLeft(draft.left)}. Starting a new one replaces it.`}
              onCarryOn={() => {
                setResumed(draft);
                open();
              }}
              onDiscard={() => keep(null)}
              onUndo={() => bringBack(draft)}
            >
              <p className="mt-2 line-clamp-2 text-[16px] leading-snug wrap-anywhere">{draft.essay}</p>
            </UnderWay>
          )}
          <Choice
            className="mt-4"
            label="Task"
            value={task}
            onChange={chooseTask}
            options={[
              {
                value: "task1",
                label: (
                  <>
                    Task 1<span className="max-[359px]:hidden">, report or letter</span>
                  </>
                ),
              },
              {
                value: "task2",
                label: (
                  <>
                    Task 2<span className="max-[359px]:hidden">, essay</span>
                  </>
                ),
              },
            ]}
          />
          <fieldset className="mt-2">
            <legend className="sr-only">Question</legend>
            <div className="divide-y border-b">
              {paper.questions.map((text, i) => (
                <label key={text} className="relative grid grid-cols-[20px_minmax(0,1fr)] items-start gap-4 py-4">
                  <input type="radio" name="question" checked={picked === i} onChange={() => setPicked(i)} className="dot-input" />
                  <Dot className="mt-[3px]" />
                  <span className={cn("text-[16px] leading-[1.5] whitespace-pre-wrap", picked !== i && "line-clamp-2 text-soft")}>
                    {text}
                  </span>
                </label>
              ))}
              <div className="py-4">
                <label className="relative grid min-h-8 grid-cols-[20px_1fr] items-center gap-4">
                  <input type="radio" name="question" checked={picked === "own"} onChange={() => setPicked("own")} className="dot-input" />
                  <Dot />
                  <span className="text-[17px] font-medium">A question of my own</span>
                </label>
                {picked === "own" && (
                  <div className="mt-3 animate-settle pl-9">
                    <Textarea
                      id="own-question"
                      aria-label="Your question"
                      aria-invalid={missing && own.trim().length < MIN_QUESTION}
                      aria-describedby="own-error"
                      autoFocus
                      value={own}
                      onChange={(event) => setOwn(event.target.value)}
                      maxLength={4000}
                      placeholder="Paste the full wording of the task…"
                      className="max-w-[64ch] text-[17px]"
                    />
                    <p id="own-error" role="alert" className="mt-1.5 text-[15px] font-medium text-accent">
                      {missing && own.trim().length < MIN_QUESTION && "Paste the whole question, so your answer can be marked against it."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </fieldset>
        </Cover>
      )}
    />
  );
}
