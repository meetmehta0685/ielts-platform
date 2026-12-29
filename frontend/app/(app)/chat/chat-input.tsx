"use client";

import { useState, type KeyboardEvent } from "react";
import { ArrowUp, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDictation } from "@/hooks/use-dictation";

export function ChatInput({ busy, onSend }: { busy: boolean; onSend: (question: string) => void }) {
  const [text, setText] = useState("");
  const dictation = useDictation({
    maxSeconds: 120,
    onTranscript: (transcript) => setText((typed) => `${typed} ${transcript}`.trim()),
    onError: toast.error,
  });
  const recording = dictation.status === "recording";
  const canSend = !busy && dictation.status === "idle" && text.trim() !== "";

  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  };

  const sendOnEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pt-2 pb-4 sm:px-6 sm:pb-6">
      <div className="flex items-end gap-2 rounded-2xl border border-input p-2 pl-4 transition-colors focus-within:border-brand">
        <textarea
          aria-label="Your question for the mentor"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={sendOnEnter}
          placeholder={recording ? "Listening. Press stop when you finish." : "Ask about any part of the test"}
          readOnly={busy}
          autoFocus
          rows={1}
          maxLength={4000}
          className="field-sizing-content max-h-[200px] min-w-0 flex-1 resize-none py-2 outline-none placeholder:text-soft"
        />
        <Button
          onClick={recording ? dictation.stop : dictation.start}
          disabled={busy || dictation.status === "starting" || dictation.status === "transcribing"}
          variant={recording ? "default" : "ghost"}
          size="icon"
          aria-label={recording ? "Stop recording" : "Ask by voice"}
        >
          {recording ? <Square className="fill-current" /> : <Mic />}
        </Button>
        <Button onClick={send} disabled={!canSend} variant="accent" size="icon" aria-label="Send">
          <ArrowUp />
        </Button>
      </div>
      <p className="mt-2 text-center text-[13px] text-soft">
        Answers come from AI. Check important advice against the official band descriptors.
      </p>
    </div>
  );
}
