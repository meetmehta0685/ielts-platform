"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dot } from "@/components/dot";
import { Button } from "@/components/ui/button";
import { formatBand } from "@/lib/bands";
import type { ListeningTest, ReadingTest } from "@/lib/exam";
import { testDraft, useDraft } from "@/hooks/use-draft";
import { Cover, Reveal } from "./cover";
import { TestPaper } from "./test-paper";
import { timeLeft, UnderWay } from "./under-way";

/** The cover of a practice test, then the test itself, then on to its result. */
export function PracticeTest({
  userId,
  papers,
  chosen,
  best,
  target,
}: {
  userId: string;
  papers: (ReadingTest | ListeningTest)[];
  /** The one asked for by its address, if any. */
  chosen?: string;
  /** The highest band so far on each paper already sat, by title. */
  best: Record<string, number>;
  target: number | null;
}) {
  const router = useRouter();
  const [id, setId] = useState((papers.find((paper) => paper.id === chosen) ?? papers[0]).id);
  const test = papers.find((paper) => paper.id === id)!;
  const isReading = "passage" in test;
  const [draft, keep, bringBack] = useDraft(userId, isReading ? "reading" : "listening", testDraft);
  const begunOn = papers.find((paper) => paper.id === draft?.id);
  const [resumed, setResumed] = useState<typeof draft>(null);

  return (
    <Reveal
      paper={
        <TestPaper
          test={test}
          context={test.title}
          begun={resumed ?? undefined}
          onKeep={(begun) => keep(begun && { id, ...begun })}
          onMarked={(marked) => router.replace(`/${isReading ? "reading" : "listening"}/${marked.id}`)}
        />
      }
      cover={(open) => (
        <Cover
          standing={{ best: Object.keys(best).length ? Math.max(...Object.values(best)) : null, target }}
          title={isReading ? "Reading" : "Listening"}
          facts={[`${test.minutes} minutes`, isReading ? "1 passage" : "1 recording", `${test.questions.length} questions`]}
          notes={[
            isReading
              ? "Go back to the passage whenever you like, just as you would in the real test."
              : "Put your headphones on, and read the questions before you press play.",
            ...(isReading ? [] : ["On exam day the recording plays once. Here you can pause it and go back."]),
            "Spelling counts in typed answers.",
            "The clock starts when you open the paper. When it runs out, your answers are handed in for you.",
          ]}
          action={
            <Button size="lg" variant={draft && begunOn ? "secondary" : "primary"} onClick={open}>
              {draft && begunOn ? "Start a new one" : "Open the paper"}
            </Button>
          }
        >
          {draft && begunOn && (
            <UnderWay
              title="You have a paper under way"
              detail={`${begunOn.title}, ${Object.values(draft.answers).filter((answer) => answer.trim()).length} of ${begunOn.questions.length} answered, ${timeLeft(draft.left)}. Starting a new one replaces it.`}
              onCarryOn={() => {
                setId(begunOn.id);
                setResumed(draft);
                open();
              }}
              onDiscard={() => keep(null)}
              onUndo={() => bringBack(draft)}
            />
          )}
          <fieldset>
            <legend className="sr-only">{isReading ? "Passage" : "Recording"}</legend>
            <div className="divide-y border-b">
              {papers.map((paper) => (
                <label key={paper.id} className="relative flex min-h-16 items-center gap-4 py-3">
                  <input type="radio" name="paper" checked={paper.id === id} onChange={() => setId(paper.id)} className="dot-input" />
                  <Dot />
                  <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4">
                    <span className="text-[17px] leading-snug font-medium">{paper.title}</span>
                    <span className="text-[15px] text-soft">
                      {paper.title in best ? `Your best, ${formatBand(best[paper.title])}` : "New to you"}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </Cover>
      )}
    />
  );
}
