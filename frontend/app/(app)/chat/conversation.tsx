"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { IconArrowUp, IconPlayerStopFilled, IconVolume } from "@tabler/icons-react";
import { ErrorNote } from "@/components/page";
import { Loader } from "@/components/mark";
import { useMounted } from "@/hooks/use-mounted";
import { errorMessage, post } from "@/lib/client";
import { speak } from "@/lib/speech";
import { ChatInput } from "./chat-input";

type Message = { role: "user" | "assistant"; content: string };

type MarkdownNode = { type: string; value?: string; children?: MarkdownNode[] };

/** Models put <br> in table cells, where markdown has no line break of its own. */
function lineBreaks() {
  return function visit(node: MarkdownNode) {
    if (node.type === "html" && /^<br\s*\/?>$/i.test(node.value ?? "")) node.type = "break";
    node.children?.forEach(visit);
  };
}

const STARTERS = [
  "How do I structure a band 8 Task 2 opinion essay?",
  "What is the difference between False and Not given?",
  "Give me a cue card topic and a structure for a band 9 answer.",
  "What are the common spelling and formatting traps in Listening?",
  "What belongs in a Task 1 overview, and where should it go?",
];

/** One thread with the mentor: a saved one, or a new one that is saved with its first answer. */
export function Conversation({ id, savedMessages = [], recent }: { id: string; savedMessages?: Message[]; recent?: ReactNode }) {
  const router = useRouter();
  const [messages, setMessages] = useState(savedMessages);
  /** The answer being written; null when the mentor is not answering. */
  const [answer, setAnswer] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ question: string; reason: string } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const mounted = useMounted();
  const latest = useRef<HTMLDivElement>(null);
  /** How many questions have been asked here. */
  const [asked, setAsked] = useState(0);

  useEffect(() => () => speechSynthesis.cancel(), []);

  // The latest question goes to the top and stays there, so its answer is read from the start as it grows.
  useEffect(() => {
    const still = !asked || matchMedia("(prefers-reduced-motion: reduce)").matches;
    latest.current?.scrollIntoView({ block: "start", behavior: still ? "instant" : "smooth" });
  }, [asked]);

  const ask = async (question: string) => {
    const before = messages;
    setMessages([...before, { role: "user", content: question }]);
    setAnswer("");
    setFailed(null);
    setAsked((count) => count + 1);
    abort.current = new AbortController();
    const { signal } = abort.current;
    let content = "";
    try {
      const response = await post("/api/chat", { sessionId: id, message: question }, signal);
      const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
      for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
        content += chunk.value;
        setAnswer(content);
      }
      // The learner may have gone to another page while this was being written.
      if (!mounted.current) return;
      if (!savedMessages.length) {
        // The conversation now has its own page. Until that takes over, the input stays off.
        router.replace(`/chat/${id}`);
        router.refresh();
        return;
      }
      router.refresh();
      setMessages([...before, { role: "user", content: question }, { role: "assistant", content }]);
    } catch (error) {
      if (signal.aborted) {
        setMessages(content ? [...before, { role: "user", content: question }, { role: "assistant", content }] : before);
        // By then the server has saved what there was, and the list can show it.
        if (content) setTimeout(() => mounted.current && router.refresh(), 1200);
      } else {
        setMessages(before);
        setFailed({ question, reason: errorMessage(error) });
      }
    }
    setAnswer(null);
  };

  const started = messages.length > 0 || failed;
  const split = failed ? messages.length : messages.findLastIndex((message) => message.role === "user");
  const show = (message: Message, i: number) =>
    message.role === "user" ? (
      <Question key={i}>{message.content}</Question>
    ) : (
      <div key={i}>
        <Answer>{message.content}</Answer>
        <ReadAloud>{message.content}</ReadAloud>
      </div>
    );
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [container-type:size]">
        <div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-10 sm:px-8 lg:pt-16">
          {!started && (
            <>
              <h1 className="title text-[34px] sm:text-[42px]">What’s holding you up?</h1>
              <p className="mt-3 max-w-[48ch] text-[17px] leading-snug text-soft">
                Ask about a band descriptor, an essay plan, a cue card or one awkward sentence.
              </p>
              <ul className="mt-9 border-t">
                {STARTERS.map((question) => (
                  <li key={question} className="border-b">
                    <button
                      type="button"
                      onClick={() => ask(question)}
                      className="group flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left text-[17px] leading-snug"
                    >
                      {question}
                      <IconArrowUp
                        aria-hidden
                        className="size-4 shrink-0 text-control transition-[color,translate] group-hover:-translate-y-0.5 group-hover:text-ink"
                      />
                    </button>
                  </li>
                ))}
              </ul>
              {recent}
            </>
          )}

          {started && (
            <div className="flex flex-col gap-9">
              <h1 className="sr-only">Your conversation with the mentor</h1>
              <div className="-mt-3 flex lg:hidden">
                <Link href="/chat" className="link py-2 text-[15px] font-medium">
                  New question
                </Link>
              </div>
              {messages.slice(0, split).map(show)}
              {/* Tall enough to let the question reach the top: the box, less its padding. */}
              <div ref={latest} className="flex min-h-[calc(100cqh-72px)] scroll-mt-8 flex-col gap-9">
                {messages.slice(split).map(show)}
                {answer && <Answer>{answer}</Answer>}
                {answer === "" && (
                  <p role="status" className="flex items-center gap-4 text-soft">
                    <Loader className="h-5" />
                    Thinking…
                  </p>
                )}
                {failed && (
                  <>
                    <Question>{failed.question}</Question>
                    <ErrorNote title="No answer came back.">
                      {failed.reason}{" "}
                      <button type="button" onClick={() => ask(failed.question)} className="link font-semibold">
                        Ask again
                      </button>
                    </ErrorNote>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <ChatInput busy={answer !== null} onSend={ask} onStop={() => abort.current?.abort()} />
    </div>
  );
}

function Question({ children }: { children: string }) {
  return <h2 className="text-[20px] leading-snug font-semibold tracking-[-0.015em] wrap-anywhere whitespace-pre-wrap">{children}</h2>;
}

const Answer = memo(function Answer({ children }: { children: string }) {
  return (
    <div className="markdown text-[17px]">
      <ReactMarkdown remarkPlugins={[remarkGfm, lineBreaks]}>{children}</ReactMarkdown>
    </div>
  );
});

function ReadAloud({ children }: { children: string }) {
  const [speaking, setSpeaking] = useState(false);
  const toggle = () => {
    if (speaking) return speechSynthesis.cancel();
    setSpeaking(true);
    speak(children.replace(/[#*_`>|]/g, "")).then(() => setSpeaking(false));
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className="mt-2 -ml-2 inline-flex h-10 items-center gap-2 rounded-full px-2 text-[14px] font-medium text-soft transition-colors hover:text-ink"
    >
      {speaking ? <IconPlayerStopFilled aria-hidden className="size-4" /> : <IconVolume aria-hidden className="size-4" />}
      {speaking ? "Stop reading" : "Read aloud"}
    </button>
  );
}
