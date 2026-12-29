import { useEffect, useRef, useState } from "react";
import { errorMessage, post } from "@/lib/client";
import { useCountdown } from "./use-countdown";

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
  const mounted = useRef(false);

  const stop = () => recorder.current?.stop();
  const [left, setLeft] = useCountdown(maxSeconds, status === "recording", stop);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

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
        if (mounted.current) transcribe(new Blob(chunks, { type: next.mimeType }));
      };
      next.start();
      recorder.current = next;
      setLeft(maxSeconds);
      setStatus("recording");
    } catch (error) {
      console.error("Microphone unavailable:", error);
      onError("We could not use your microphone. Allow it for this site in your browser, then try again.");
      setStatus("idle");
    }
  };

  return { status, elapsed: maxSeconds - left, start, stop };
}
