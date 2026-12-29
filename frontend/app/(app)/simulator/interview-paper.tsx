"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { ExamFrame, type PaperProps } from "@/components/exam/exam-frame";
import { Button } from "@/components/ui/button";
import { mark, type Marked } from "@/lib/client";
import { INTERVIEW_MINUTES, MIN_ANSWER_WORDS } from "@/lib/speaking";
import { countWords } from "@/lib/utils";

const InterviewRoom = dynamic(() => import("./interview-room"), { ssr: false });

/** The mock's speaking paper: a voice interview with the AI examiner, marked from the learner's side of it. */
export function InterviewPaper({ onMarked, ...frame }: PaperProps & { onMarked: (marked: Marked) => void }) {
  const [ended, setEnded] = useState(false);
  const [transcript, setTranscript] = useState("");
  // Leaving the room clears its transcript; what was said is kept here for marking.
  const keepTranscript = useCallback((text: string) => {
    if (text) setTranscript(text);
  }, []);

  return (
    <ExamFrame
      {...frame}
      name="Speaking"
      minutes={INTERVIEW_MINUTES}
      warning={!ended && "This ends the interview."}
      onSubmit={async () => {
        setEnded(true);
        if (countWords(transcript) < MIN_ANSWER_WORDS) throw new Error("The examiner did not hear enough to mark.");
        onMarked(await mark("/api/speaking", { part: null, transcript }));
      }}
    >
      {ended ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
          <p>The interview has ended. Submit it for marking, or start it again.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setTranscript("");
              setEnded(false);
            }}
          >
            Start again
          </Button>
        </div>
      ) : (
        <InterviewRoom onTranscript={keepTranscript} />
      )}
    </ExamFrame>
  );
}
