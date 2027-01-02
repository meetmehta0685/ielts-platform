"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { IconArrowUp, IconMicrophone, IconPlayerStopFilled } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useDictation } from "@/hooks/use-dictation";
import { question } from "@/lib/question";

export function ChatInput({ busy, onSend, onStop }: { busy: boolean; onSend: (question: string) => void; onStop: () => void }) {
  const [text, setText] = useState(() => question.draft);
  useEffect(() => {
    question.draft = text;
  }, [text]);
  const field = useRef<HTMLTextAreaElement>(null);
  // Ready to type at a desk. On a touch screen this would throw the keyboard up over the page.
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || !field.current) return;
    field.current.focus();
    field.current.setSelectionRange(field.current.value.length, field.current.value.length);
  }, []);
  const [problem, setProblem] = useState<string | null>(null);
  const dictation = useDictation({
    maxSeconds: 120,
    onTranscript: (transcript) => setText((typed) => `${typed} ${transcript}`.trim()),
    onError: setProblem,
  });
  const recording = dictation.status === "recording";
  const canSend = !busy && dictation.status === "idle" && text.trim() !== "";

  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
    setProblem(null);
  };

  const sendOnEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };

  return (
    <div className="relative mx-auto w-full max-w-[760px] px-4 pb-4 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-8 before:bg-linear-to-t before:from-page before:to-transparent sm:px-8 sm:pb-6">
      {problem && (
        <p role="alert" className="mb-2.5 animate-settle px-5 text-[15px] leading-snug font-medium text-pretty">
          {problem}
        </p>
      )}
      <div className="flex items-end gap-1 rounded-[26px] border border-control bg-page p-1 pl-5 transition-colors focus-within:border-ink hover:border-ink focus-within:hover:border-ink">
        <textarea
          ref={field}
          aria-label="Your question for the mentor"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={sendOnEnter}
          placeholder={
            recording
              ? "Listening. Press stop when you’ve finished…"
              : dictation.status === "transcribing"
                ? "Writing that down…"
                : "Ask about any part of the test…"
          }
          rows={1}
          maxLength={4000}
          className="field-sizing-content max-h-[200px] min-h-11 min-w-0 flex-1 resize-none self-center py-2.5 text-[16px] leading-6 outline-none"
        />
        <Button
          onClick={() => {
            setProblem(null);
            if (recording) dictation.stop();
            else dictation.start();
          }}
          disabled={dictation.status === "starting" || dictation.status === "transcribing"}
          variant={recording ? "primary" : "ghost"}
          size="icon"
          aria-label={recording ? "Stop recording" : "Ask out loud"}
        >
          {recording ? <IconPlayerStopFilled aria-hidden /> : <IconMicrophone aria-hidden />}
        </Button>
        {busy ? (
          <Button onClick={onStop} size="icon" aria-label="Stop the answer">
            <IconPlayerStopFilled aria-hidden />
          </Button>
        ) : (
          <Button onClick={send} disabled={!canSend} size="icon" aria-label="Send">
            <IconArrowUp aria-hidden />
          </Button>
        )}
      </div>
      <p className="mt-2 text-center text-[13px] text-soft">An AI answers these. It can be wrong, so check anything that matters.</p>
    </div>
  );
}
