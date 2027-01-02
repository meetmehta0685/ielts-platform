"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconMicrophone, IconPlayerStopFilled, IconVolume } from "@tabler/icons-react";
import { CueCard } from "@/components/cue-card";
import { ErrorNote } from "@/components/page";
import { Loader } from "@/components/mark";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Choice } from "@/components/ui/choice";
import { Field, Textarea } from "@/components/ui/input";
import { useCountdown } from "@/hooks/use-countdown";
import { useDictation } from "@/hooks/use-dictation";
import { useLeaveGuard } from "@/hooks/use-leave-guard";
import { useMounted } from "@/hooks/use-mounted";
import { errorMessage, mark } from "@/lib/client";
import { leave, whenOnline } from "@/lib/leave";
import { MIN_ANSWER_WORDS, SPEAKING_PARTS, type SpeakingPart } from "@/lib/speaking";
import { speak } from "@/lib/speech";
import { cn, countWords, formatClock, plural } from "@/lib/utils";
import { VoiceTrack } from "./voice-track";

/** One part of the speaking test: hear the question, prepare if the part allows it, record, then get it marked. */
export function SpeakingPractice({ part }: { part: SpeakingPart }) {
  const router = useRouter();
  const mounted = useMounted();
  const [preparing, setPreparing] = useState(false);
  const [marking, setMarking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const voice = useVoice(part);

  const recorder = useDictation({
    maxSeconds: part.answerSeconds,
    onTranscript: (heard) =>
      countWords(heard) < MIN_ANSWER_WORDS
        ? setError("We only heard a word or two. Check your microphone and record again.")
        : setTranscript(heard),
    onError: setError,
  });

  const toQuestion = () => !matchMedia("(min-width: 80rem)").matches && window.scrollTo({ top: 0 });

  const record = () => {
    toQuestion();
    voice.stop();
    setPreparing(false);
    setTranscript("");
    setError(null);
    recorder.start();
  };
  const [prepLeft, setPrepLeft] = useCountdown(part.prepSeconds, preparing, record);

  const prepare = () => {
    toQuestion();
    setPrepLeft(part.prepSeconds);
    setError(null);
    setPreparing(true);
  };

  const submit = async () => {
    setMarking(true);
    setError(null);
    try {
      const { id } = await mark("/api/speaking", { part: part.part, transcript });
      if (mounted.current) router.push(`/speaking/${id}`);
    } catch (error) {
      setError(errorMessage(error));
      setMarking(false);
    }
  };

  const phase = marking
    ? "marking"
    : recorder.status !== "idle"
      ? recorder.status
      : preparing
        ? "preparing"
        : transcript
          ? "recorded"
          : "ready";

  // An answer on its way to be marked is saved whatever happens here, so only an unmarked one is asked about.
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const unmarked = phase === "recording" || phase === "transcribing" || phase === "recorded";
  useLeaveGuard((go = () => router.replace("/dashboard")) => setLeaving(() => go), unmarked);

  // On a small screen the question is what matters once the clock runs: all above it folds away, and the recorder is one row.
  const answering = phase !== "ready" && phase !== "recorded" && phase !== "marking";
  // With one thing to press, the recorder is already a single row.
  const row = !error && (answering || (phase === "ready" && !part.prepSeconds));
  const waiting = phase === "starting" || phase === "transcribing" || phase === "marking";

  const limit = formatClock(part.answerSeconds);
  const length = plural(countWords(transcript), "word");
  /** `brief` stands in for the note below the wide layout, where there is less room beside the clock. */
  const captions: Record<typeof phase, { title: string; seconds: number; note: string; brief?: string }> = {
    ready: {
      title: "Ready when you are",
      seconds: part.prepSeconds || part.answerSeconds,
      note: part.prepSeconds ? `to prepare, then up to ${limit} to speak` : "to speak. It stops by itself.",
      brief: row ? "to speak" : undefined,
    },
    preparing: { title: "Preparing", seconds: prepLeft, note: "left, then recording starts by itself", brief: "to prepare" },
    starting: { title: "Starting your microphone…", seconds: 0, note: `of ${limit}` },
    recording: { title: "Recording", seconds: recorder.elapsed, note: `of ${limit}` },
    transcribing: { title: "Writing down what you said…", seconds: recorder.elapsed, note: "recorded" },
    recorded: { title: "Recorded", seconds: recorder.elapsed, note: length },
    marking: { title: "Marking your answer…", seconds: recorder.elapsed, note: length },
  };
  const { title, seconds, note, brief = waiting ? title : undefined } = captions[phase];

  return (
    <>
      <div className="on-stock min-h-[calc(100dvh-116px)] lg:min-h-dvh">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-x-16 gap-y-9 px-5 pt-8 short:gap-y-4 short:pt-4 pb-5 sm:px-10 lg:pt-14 xl:grid xl:pb-12 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start xl:px-14">
          <div className="flex min-w-0 flex-col items-start gap-6 short:gap-4">
            <Fold away={phase !== "ready"}>
              <h1 className="display -ml-[0.05em] text-[64px] max-[359px]:text-[48px] short:text-[30px]! sm:text-[96px] xl:text-[124px]">
                Speaking
              </h1>
            </Fold>
            <Fold away={answering}>
              <Choice
                label="Part"
                value={String(part.part)}
                disabled={phase === "recording" || waiting}
                onChange={(next) => leave(() => router.replace(`/speaking?part=${next}`, { scroll: false }))}
                options={SPEAKING_PARTS.map((p) => ({ value: String(p.part), label: `Part ${p.part}` }))}
              />
            </Fold>
            <Fold away={phase !== "ready"} className="short:hidden">
              <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{part.heading}</h2>
              <p className="mt-0.5 text-[17px] text-soft">{part.lead}</p>
            </Fold>
            {part.cue ? (
              <CueCard card={part.cue} />
            ) : (
              <p className="title py-2 text-[28px] leading-[1.25] short:py-0 max-[359px]:short:text-[25px] sm:text-[34px]">
                {part.question}
              </p>
            )}
            <Button
              onClick={voice.playing ? voice.stop : voice.play}
              variant="secondary"
              size="sm"
              disabled={phase === "recording" || waiting}
              className={cn("h-11 self-start", answering && phase !== "preparing" && "max-xl:hidden")}
            >
              {voice.playing ? <IconPlayerStopFilled aria-hidden /> : <IconVolume aria-hidden />}
              {voice.playing ? "Stop" : "Hear the examiner ask it"}
            </Button>
            {part.cue && (
              <Field label="Your notes, not marked" className="w-full">
                <Textarea placeholder="A word or two for each point…" className="sheet min-h-32 text-[18px]" />
              </Field>
            )}
          </div>

          {/* Below the wide layout it stays docked at the foot of the screen, so the question can be read while speaking. */}
          <section
            aria-label="Recorder"
            className={cn(
              "sheet sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-10 mt-auto p-4 max-xl:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_10px_32px_rgb(0_0_0/0.14)] sm:p-5 lg:bottom-5 xl:top-10 xl:bottom-auto xl:mt-0 xl:block xl:p-7",
              row && "flex items-center gap-x-4 gap-y-3 sm:gap-x-6",
              phase === "recording" && "flex-wrap",
            )}
          >
            <p role="status" className="label max-xl:sr-only">
              {title}
            </p>
            <p
              className={cn(
                "flex items-baseline gap-3 xl:mt-2 xl:flex-col xl:gap-2",
                row && "min-w-0 max-xl:items-center",
                phase === "ready" && !row && !error && "short:hidden",
              )}
            >
              <span className="title text-[40px] leading-none tabular-nums xl:text-[72px]">{formatClock(seconds)}</span>
              <span className="min-w-0 text-[15px] leading-snug text-soft xl:text-[16px]">
                {brief && <span className={cn("xl:hidden", !waiting && "max-[359px]:sr-only")}>{brief}</span>}
                <span className={cn(phase === "recording" ? "max-xl:sr-only" : brief && "max-xl:hidden")}>{note}</span>
              </span>
            </p>
            <div
              className={cn(
                "my-3 xl:my-6",
                phase === "recording" && "max-xl:my-0 max-xl:min-w-0 max-xl:flex-1 max-sm:order-last max-sm:basis-full max-sm:*:*:h-5",
                phase !== "recording" && phase !== "marking" && "max-xl:hidden",
              )}
            >
              {phase === "marking" && (
                <div className="flex h-10 items-center xl:h-16">
                  <Loader />
                </div>
              )}
              {/* Only hidden while marking: what it has drawn is kept nowhere else, and is wanted back if marking fails. */}
              <div className={cn(phase === "marking" && "hidden")}>
                <VoiceTrack
                  key={error && !transcript ? "failed" : "clear"}
                  seconds={part.answerSeconds}
                  active={phase === "recording"}
                  level={recorder.level}
                />
              </div>
            </div>

            {transcript && (
              <section className="animate-settle max-xl:my-3 xl:mb-6">
                <h3 className="label mb-1">What we heard</h3>
                <p className="paper-text max-h-[84px] overflow-y-auto text-[16px] xl:max-h-[240px] xl:text-[17px] leading-[1.5] wrap-anywhere">
                  {transcript}
                </p>
              </section>
            )}
            {error && (
              <div className="max-xl:my-3 xl:mb-6">
                <ErrorNote title={transcript ? "That wasn’t marked." : "That didn’t work."}>
                  {error}
                  {transcript && " Your answer is still here."}
                </ErrorNote>
              </div>
            )}

            <div
              className={cn(
                "flex flex-col gap-2.5 max-xl:flex-row-reverse max-xl:empty:hidden max-xl:*:min-w-0 max-xl:*:flex-1 max-xl:*:px-3 max-[359px]:*:text-[15px] max-[359px]:*:flex-auto! max-[359px]:*:px-2! max-[359px]:*:gap-1",
                row ? "max-xl:ml-auto max-xl:shrink-0" : "max-xl:mt-3",
                phase === "ready" && !error && "short:mt-0",
              )}
            >
              {phase === "ready" && part.prepSeconds > 0 && (
                <Button onClick={prepare} size="lg">
                  <span className="max-[359px]:hidden">Start the minute</span>
                  <span className="min-[360px]:hidden">Prepare</span>
                </Button>
              )}
              {(phase === "ready" || phase === "preparing") && (
                <Button onClick={record} variant={phase === "ready" && part.prepSeconds > 0 ? "secondary" : "primary"} size="lg">
                  <IconMicrophone aria-hidden className={cn(part.prepSeconds > 0 && "max-[359px]:hidden")} /> Start speaking
                </Button>
              )}
              {phase === "recording" && (
                <Button onClick={recorder.stop} size="lg">
                  <IconPlayerStopFilled aria-hidden /> I’ve finished
                </Button>
              )}
              {phase === "recorded" && (
                <>
                  <Button onClick={submit} size="lg">
                    Mark my answer
                  </Button>
                  <Button onClick={record} variant="ghost">
                    Record again
                  </Button>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
      <Dialog
        open={leaving !== null}
        title="Leave this answer?"
        body="It hasn’t been marked, so the recording and what we heard will be lost."
        onClose={() => setLeaving(null)}
      >
        <Button
          variant="secondary"
          onClick={() =>
            whenOnline(() => {
              setLeaving(null);
              leaving?.();
            })
          }
        >
          Leave it
        </Button>
        <Button onClick={() => setLeaving(null)}>Stay here</Button>
      </Dialog>
    </>
  );
}

/** Something above the question, which below the wide layout closes up while `away` and takes its gap with it. */
function Fold({ away, className, children }: { away: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "grid w-full grid-rows-[1fr] transition-[grid-template-rows,margin,opacity,visibility] duration-300",
        away && "max-xl:invisible max-xl:-mb-6 short:-mb-4 max-xl:grid-rows-[0fr] max-xl:opacity-0",
        className,
      )}
    >
      <div className={cn("min-h-0 min-w-0", away && "max-xl:overflow-hidden")}>{children}</div>
    </div>
  );
}

/** Reads the question aloud in the examiner's ElevenLabs voice, or the browser's own when that is unavailable. */
function useVoice({ part, question }: SpeakingPart) {
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  const stop = () => {
    audio.current?.pause();
    audio.current = null;
    speechSynthesis.cancel();
    setPlaying(false);
  };
  useEffect(() => stop, []);

  const play = () => {
    setPlaying(true);
    const recording = new Audio(`/api/speaking/voice?part=${part}`);
    audio.current = recording;
    recording.onended = () => setPlaying(false);
    recording.onerror = () => audio.current === recording && speak(question).then(() => setPlaying(false));
    // Rejects on a failed load, which onerror handles, and when stopped early.
    recording.play().catch(() => {});
  };

  return { playing, play, stop };
}
