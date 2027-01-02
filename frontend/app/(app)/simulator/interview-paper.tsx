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
  const [joined, setJoined] = useState(false);
  /** The clock waits for the examiner's first words. */
  const [begun, setBegun] = useState(false);
  /** The line is down, or the examiner is out of the room. */
  const [cutOff, setCutOff] = useState(false);
  const [transcript, setTranscript] = useState("");

  const tooShort = countWords(transcript) < MIN_ANSWER_WORDS;
  const heardLittle = ended
    ? "The interview stopped before you had said enough to mark."
    : "The examiner has only heard a word or two. Say a little more, and check your microphone is on.";

  return (
    <ExamFrame
      {...frame}
      name="Speaking"
      minutes={INTERVIEW_MINUTES}
      unmarkable={tooShort && (begun ? heardLittle : "The examiner hasn’t asked anything yet, so there is nothing to mark.")}
      over={ended !== null}
      paused={ended !== null || !begun || cutOff}
      onRestart={onRestart}
      warning={!ended && "This ends the interview and marks what you have said so far."}
      onSubmit={async () => {
        setEnded((reason) => reason ?? "The interview has ended.");
        return mark("/api/speaking", { part: null, transcript });
      }}
    >
      {ended ? (
        <div className="flex h-full flex-col items-center justify-center p-6 text-center">
          <p role="status" className="title max-w-[22ch] text-[28px] text-balance">
            {ended}
          </p>
          <p className="mt-3 max-w-[44ch] text-[17px] text-pretty text-soft">
            {tooShort
              ? "The clock has stopped, and the papers you have handed in are safe."
              : "The clock has stopped. Hand in what you said for marking, or start the interview again."}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2 max-sm:w-full max-sm:flex-col-reverse">
            {tooShort && (
              <Button variant="secondary" size="lg" onClick={frame.onSkip}>
                Finish without Speaking
              </Button>
            )}
            <Button variant={tooShort ? "primary" : "secondary"} size="lg" onClick={onRestart}>
              {joined ? "Start the interview again" : "Try again"}
            </Button>
          </div>
        </div>
      ) : (
        <InterviewRoom
          onJoined={() => setJoined(true)}
          onBegun={() => setBegun(true)}
          onCutOff={setCutOff}
          onRestart={onRestart}
          onTranscript={setTranscript}
          onEnded={setEnded}
        />
      )}
    </ExamFrame>
  );
}
