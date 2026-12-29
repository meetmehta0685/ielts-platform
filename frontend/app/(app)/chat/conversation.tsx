"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Volume2 } from "lucide-react";
import { ErrorNote } from "@/components/page";
import { errorMessage, post } from "@/lib/client";
import { speak } from "@/lib/speech";
import { ChatInput } from "./chat-input";

type Message = { role: "user" | "assistant"; content: string };

const STARTERS = [
  "How do I structure a band 8 Task 2 opinion essay?",
  "What is the difference between False and Not given?",
  "Give me a cue card topic and a structure for a band 9 answer.",
  "What are the common spelling and formatting traps in Listening?",
  "What belongs in a Task 1 overview, and where should it go?",
];

const toggleSpeech = (markdown: string) =>
  speechSynthesis.speaking ? speechSynthesis.cancel() : speak(markdown.replace(/[#*_`>|]/g, ""));

/** One thread with the mentor: a saved one, or a new one that is saved with its first answer. */
export function Conversation({
  id,
  savedMessages = [],
  intro,
  recent,
}: {
  id: string;
  savedMessages?: Message[];
  intro?: ReactNode;
  recent?: ReactNode;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(savedMessages);
  /** The answer being written; null when the mentor is not answering. */
  const [answer, setAnswer] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ question: string; reason: string } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  /** Off once the learner scrolls up to read while an answer is arriving. */
  const following = useRef(true);

  useEffect(
    () => () => {
      abort.current?.abort();
      speechSynthesis.cancel();
    },
    []
  );

  useEffect(() => {
    if (messages.length && following.current) bottom.current?.scrollIntoView();
  }, [messages, answer, failed]);

  const ask = async (question: string) => {
    const before = messages;
    setMessages([...before, { role: "user", content: question }]);
    setAnswer("");
    setFailed(null);
    following.current = true;
    abort.current = new AbortController();
    const { signal } = abort.current;
    try {
      const response = await post("/api/chat", { sessionId: id, message: question }, signal);
      const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
      let content = "";
      for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        content += chunk.value;
        setAnswer(content);
      }
      if (!savedMessages.length) {
        // The conversation now has its own page. Until that takes over, the input stays off.
        router.replace(`/chat/${id}`);
        router.refresh();
        return;
      }
      router.refresh();
      setMessages([...before, { role: "user", content: question }, { role: "assistant", content }]);
    } catch (error) {
      if (signal.aborted) return;
      setMessages(before);
      setFailed({ question, reason: errorMessage(error) });
    }
    setAnswer(null);
  };

  const started = messages.length > 0 || failed;
  return (
    <div className="flex h-full flex-col">
      <div
        className="min-h-0 flex-1 overflow-y-auto"
        onScroll={({ currentTarget: box }) => {
          following.current = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
        }}
      >
        <div className="mx-auto w-full max-w-[720px] px-4 pt-8 pb-10 sm:px-6">
          {!started && (
            <div className="lg:pt-10">
              {intro}
              <ul className="mt-10 divide-y border-y">
                {STARTERS.map((question) => (
                  <li key={question}>
                    <button type="button" onClick={() => ask(question)} className="w-full py-3.5 text-left hover:underline">
                      {question}
                    </button>
                  </li>
                ))}
              </ul>
              {recent}
            </div>
          )}

          {started && (
            <div className="flex flex-col gap-8">
              <Link href="/chat" className="link self-start text-sm lg:hidden">
                All conversations
              </Link>
              {messages.map((message, i) =>
                message.role === "user" ? (
                  <Question key={i}>{message.content}</Question>
                ) : (
                  <div key={i}>
                    <Answer>{message.content}</Answer>
                    <button
                      type="button"
                      onClick={() => toggleSpeech(message.content)}
                      className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-soft hover:text-ink"
                    >
                      <Volume2 className="size-3.5" />
                      Listen
                    </button>
                  </div>
                )
              )}
              {answer && <Answer>{answer}</Answer>}
              {answer === "" && (
                <p role="status" className="animate-pending text-soft">
                  Thinking…
                </p>
              )}
              {failed && (
                <>
                  <Question>{failed.question}</Question>
                  <ErrorNote title="The mentor did not answer.">
                    {failed.reason}{" "}
                    <button type="button" onClick={() => ask(failed.question)} className="link font-medium">
                      Ask again
                    </button>
                  </ErrorNote>
                </>
              )}
            </div>
          )}
          <div ref={bottom} />
        </div>
      </div>
      <ChatInput busy={answer !== null} onSend={ask} />
    </div>
  );
}

function Question({ children }: { children: string }) {
  return (
    <p className="max-w-[85%] self-end rounded-2xl bg-panel-strong px-4 py-2.5 leading-relaxed wrap-anywhere whitespace-pre-wrap sm:max-w-[75%]">
      {children}
    </p>
  );
}

function Answer({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
