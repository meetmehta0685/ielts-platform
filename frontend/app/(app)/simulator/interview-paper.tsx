"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ExamFrame, type PaperProps } from "@/components/exam/exam-frame";
import { Button } from "@/components/ui/button";
import { mark } from "@/lib/client";
import { INTERVIEW_MINUTES, MIN_ANSWER_WORDS } from "@/lib/speaking";
import { countWords } from "@/lib/utils";

const InterviewRoom = dynamic(() => import("./interview-room"), { ssr: false });

/** The mock's speaking paper. Starting again is a new interview with a new clock. */
export function InterviewPaper(props: PaperProps) {
  const [attempt, setAttempt] = useState(0);
  return <Interview key={attempt} {...props} onRestart={() => setAttempt(attempt + 1)} />;
}

/** A voice interview with the AI examiner, marked from the learner's side of it. */
function Interview({ onRestart, ...frame }: PaperProps & { onRestart: () => void }) {
  /** Why the interview is over; null while it runs. */
  const [ended, setEnded] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");

  return (
    <ExamFrame
      {...frame}
      name="Speaking"
      minutes={INTERVIEW_MINUTES}
      warning={!ended && "This ends the interview."}
      onSubmit={async () => {
        setEnded((reason) => reason ?? "The interview has ended.");
        if (countWords(transcript) < MIN_ANSWER_WORDS) throw new Error("The examiner did not hear enough to mark.");
        return mark("/api/speaking", { part: null, transcript });
      }}
    >
      {ended ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
          <p role="status">
            {ended} {transcript && "Submit what you said for marking, or start again."}
          </p>
          <Button variant="secondary" onClick={onRestart}>
            Start again
          </Button>
        </div>
      ) : (
        <InterviewRoom onTranscript={setTranscript} onEnded={setEnded} />
      )}
    </ExamFrame>
  );
}
