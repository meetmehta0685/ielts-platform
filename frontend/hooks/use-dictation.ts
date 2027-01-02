import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage, post } from "@/lib/client";
import { useCountdown } from "./use-countdown";
import { useMounted } from "./use-mounted";

/** Reads how loud a stream is right now, 0 to 1, until `close` is called. */
function meter(stream: MediaStream) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  return {
    read: () => {
      analyser.getFloatTimeDomainData(samples);
      const power = samples.reduce((sum, x) => sum + x * x, 0) / samples.length;
      // Ears hear in decibels: from a quiet room at -50 to someone talking loudly into the microphone at -6.
      return Math.max(0, Math.min(1, (10 * Math.log10(power + 1e-10) + 50) / 44)) ** 1.5;
    },
    close: () => void context.close(),
  };
}

const extension = (mimeType: string) => (mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm");

/** Records the microphone for up to `maxSeconds`, then has the recording transcribed. */
export function useDictation({
  maxSeconds,
  onTranscript,
  onError,
}: {
  maxSeconds: number;
  onTranscript: (transcript: string) => void;
  onError: (message: string) => void;
}) {
  const [status, setStatus] = useState<"idle" | "starting" | "recording" | "transcribing">("idle");
  const recorder = useRef<MediaRecorder | null>(null);
  const loudness = useRef<ReturnType<typeof meter> | null>(null);
  const mounted = useMounted();

  const stop = () => recorder.current?.state === "recording" && recorder.current.stop();
  const [left, setLeft] = useCountdown(maxSeconds, status === "recording", stop);

  useEffect(
    () => () => {
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
      loudness.current?.close();
      loudness.current = null;
    },
    [],
  );

  const transcribe = async (audio: Blob) => {
    setStatus("transcribing");
    try {
      const form = new FormData();
      form.append("audio", audio, `answer.${extension(audio.type)}`);
      const { transcript } = await (await post("/api/speaking/transcribe", form)).json();
      if (!transcript) throw new Error("We could not hear anything. Check your microphone and try again.");
      onTranscript(transcript);
    } catch (error) {
      onError(errorMessage(error));
    }
    setStatus("idle");
  };

  const start = async () => {
    if (status !== "idle") return;
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) return stream.getTracks().forEach((track) => track.stop());

      const chunks: Blob[] = [];
      const next = new MediaRecorder(stream, { audioBitsPerSecond: 64_000 });
      next.ondataavailable = (event) => chunks.push(event.data);
      next.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        loudness.current?.close();
        loudness.current = null;
        if (mounted.current) transcribe(new Blob(chunks, { type: next.mimeType }));
      };
      next.start();
      loudness.current = meter(stream);
      recorder.current = next;
      setLeft(maxSeconds);
      setStatus("recording");
    } catch (error) {
      console.error("Microphone unavailable:", error);
      onError("We could not use your microphone. Allow it for this site in your browser, then try again.");
      setStatus("idle");
    }
  };

  /** How loud the microphone is right now, 0 to 1. */
  const level = useCallback(() => loudness.current?.read() ?? 0, []);

  return { status, elapsed: maxSeconds - left, start, stop, level };
}
