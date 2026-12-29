"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { CueCard } from "@/components/cue-card";
import { ErrorNote, Page, Panel, ProgressBar } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useCountdown } from "@/hooks/use-countdown";
import { useDictation } from "@/hooks/use-dictation";
import { useMounted } from "@/hooks/use-mounted";
import { errorMessage, mark } from "@/lib/client";
import { MIN_ANSWER_WORDS, SPEAKING_PARTS, type SpeakingPart } from "@/lib/speaking";
import { speak } from "@/lib/speech";
import { countWords, formatClock, plural } from "@/lib/utils";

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

  const record = () => {
    voice.stop();
    setPreparing(false);
    setTranscript("");
    setError(null);
    recorder.start();
  };
  const [prepLeft, setPrepLeft] = useCountdown(part.prepSeconds, preparing, record);

  const prepare = () => {
    setPrepLeft(part.prepSeconds);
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

  const { title, seconds, note } = {
    ready: {
      title: "Ready when you are",
      seconds: part.prepSeconds || part.answerSeconds,
      note: part.prepSeconds
        ? `to prepare, then up to ${formatClock(part.answerSeconds)} to speak`
        : "to speak. Recording stops by itself.",
    },
    preparing: { title: "Preparation", seconds: prepLeft, note: "left. Recording starts by itself." },
    starting: { title: "Starting your microphone…", seconds: 0, note: `of ${formatClock(part.answerSeconds)}` },
    recording: { title: "Recording", seconds: recorder.elapsed, note: `of ${formatClock(part.answerSeconds)}` },
    transcribing: { title: "Transcribing your answer…", seconds: recorder.elapsed, note: "recorded" },
    recorded: { title: "Recorded", seconds: recorder.elapsed, note: `recorded, ${plural(countWords(transcript), "word")}` },
    marking: { title: "Marking your answer…", seconds: recorder.elapsed, note: "recorded" },
  }[phase];
  const waiting = phase === "starting" || phase === "transcribing" || phase === "marking";

  return (
    <Page
      title={part.heading}
      lead={part.lead}
      actions={
        <SegmentedControl
          label="Speaking part"
          value={String(part.part)}
          disabled={phase === "recording" || waiting}
          onChange={(next) => router.replace(`/speaking?part=${next}`)}
          options={SPEAKING_PARTS.map((p) => ({ value: String(p.part), label: `Part ${p.part}` }))}
        />
      }
    >
      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col gap-4 lg:col-span-7">
          {part.cue ? (
            <CueCard card={part.cue} />
          ) : (
            <section className="rounded-2xl p-6 shadow-tile sm:p-8">
              <h2 className="mb-4 text-sm text-soft">The examiner asks</h2>
              <p className="text-[22px] leading-snug font-medium sm:text-2xl">{part.question}</p>
            </section>
          )}
          <Button
            onClick={voice.play}
            variant="secondary"
            size="sm"
            disabled={voice.playing || phase === "recording" || waiting}
            className="self-start"
          >
            <Volume2 />
            Hear the question
          </Button>
          {part.cue && (
            <Panel title="Your notes" aside="Not marked">
              <Textarea aria-label="Your notes" placeholder="A few words for each point on the card" />
            </Panel>
          )}
        </div>

        <Panel title={title} className="lg:col-span-5">
          <p className="font-display text-[72px] tabular-nums sm:text-[88px]">{formatClock(seconds)}</p>
          <p className="mt-3 mb-6 text-[15px] text-soft">{note}</p>
          {phase === "recording" && <ProgressBar value={recorder.elapsed / part.answerSeconds} className="mb-6" />}

          {transcript && (
            <section className="mb-6 rounded-lg bg-sheet p-4">
              <h3 className="mb-1 text-sm text-soft">What we heard</h3>
              <p className="text-[15px] leading-relaxed">{transcript}</p>
            </section>
          )}
          {error && (
            <div className="mb-6">
              <ErrorNote title="Your answer was not marked.">{error}</ErrorNote>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {phase === "ready" && part.prepSeconds > 0 && (
              <Button onClick={prepare} variant="accent" size="lg">
                Start preparing
              </Button>
            )}
            {(phase === "ready" || phase === "preparing") && (
              <Button
                onClick={record}
                variant={phase === "ready" && part.prepSeconds > 0 ? "secondary" : "accent"}
                size="lg"
              >
                <Mic /> Start speaking
              </Button>
            )}
            {phase === "recording" && (
              <Button onClick={recorder.stop} size="lg">
                <Square className="fill-current" /> Stop recording
              </Button>
            )}
            {phase === "recorded" && (
              <>
                <Button onClick={submit} variant="accent" size="lg">
                  Mark my answer
                </Button>
                <Button onClick={record} variant="ghost" size="lg">
                  Record again
                </Button>
              </>
            )}
          </div>
        </Panel>
      </div>
    </Page>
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
