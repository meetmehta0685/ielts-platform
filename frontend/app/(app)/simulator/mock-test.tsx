"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Cover, Reveal } from "@/components/exam/cover";
import { EssayPaper } from "@/components/exam/essay-paper";
import { TestPaper } from "@/components/exam/test-paper";
import { MockRow } from "@/components/mock-row";
import { timeLeft, UnderWay } from "@/components/exam/under-way";
import { Mark } from "@/components/mark";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { mockDraft, useDraft } from "@/hooks/use-draft";
import { useLeaveGuard } from "@/hooks/use-leave-guard";
import { MODULES, type Module } from "@/lib/bands";
import { LONGEST_HOURS, reportPath, type Mock } from "@/lib/mocks";
import { whenOnline } from "@/lib/leave";
import type { Marked } from "@/lib/client";
import type { ListeningTest, ReadingTest } from "@/lib/exam";
import { INTERVIEW_MINUTES } from "@/lib/speaking";
import { cn } from "@/lib/utils";
import { MOCK_ESSAY_QUESTION, PAPERS } from "@/lib/writing";
import { InterviewPaper } from "./interview-paper";
import { MockReport } from "./mock-report";

type Outline = Record<Module, { content: string; minutes: number }>;

/**
 * All four papers in one sitting. Each is marked and saved as it is handed in, and the next one's clock
 * only starts when the learner opens it.
 */
export function MockTest({
  listening,
  reading,
  name,
  target,
  last,
  userId,
}: {
  listening: ListeningTest;
  reading: ReadingTest;
  name: string;
  target: number | null;
  /** The mock they finished most recently. */
  last?: Mock;
  userId: string;
}) {
  const router = useRouter();
  /** One entry per finished paper, in exam order; null for a paper left unmarked. */
  const [results, setResults] = useState<(Marked | null)[]>([]);
  const [draft, keep, bringBack] = useDraft(userId, "mock", mockDraft);
  const [begun, setBegun] = useState<Omit<NonNullable<typeof draft>, "results">>({ startedAt: 0 });
  // Yesterday's mock is not one sitting any more.
  const [openedAt] = useState(() => Date.now());
  const unfinished = draft && openedAt - draft.startedAt < LONGEST_HOURS * 3_600_000 ? draft : null;
  const keepPaper = (paper: Pick<typeof begun, "essay" | "test">) => keep({ startedAt: begun.startedAt || openedAt, results, ...paper });

  const outline: Outline = {
    Listening: { content: `${listening.questions.length} questions on one recording`, minutes: listening.minutes },
    Reading: { content: `${reading.questions.length} questions on one passage`, minutes: reading.minutes },
    Writing: { content: `One Task 2 essay, at least ${PAPERS.task2.minWords} words`, minutes: PAPERS.task2.minutes },
    Speaking: { content: "A live voice interview with an AI examiner", minutes: INTERVIEW_MINUTES },
  };

  const current = MODULES[results.length];
  if (!current) return <MockReport name={name} target={target} results={results} />;

  const finish = (result: Marked | null) => {
    const finished = [...results, result];
    const startedAt = begun.startedAt || openedAt;
    setBegun({ startedAt });
    keep(finished.length < MODULES.length ? { startedAt, results: finished } : null);
    // The report has its own address to come back to. Without a connection, or any marks, it is only shown here.
    if (finished.length === MODULES.length && finished.some(Boolean) && navigator.onLine)
      router.replace(reportPath(finished.map((paper) => paper?.id ?? null)));
    else setResults(finished);
  };
  const frame = {
    context: `Full mock, paper ${results.length + 1} of ${MODULES.length}`,
    onMarked: finish,
    onSkip: () => finish(null),
    placeKept: results.length > 0 ? `Your mock is kept for ${LONGEST_HOURS} hours from when you began it.` : undefined,
  };
  const testPaper = (test: ListeningTest | ReadingTest) => (
    <TestPaper
      test={test}
      begun={begun.test?.id === test.id ? begun.test : undefined}
      onKeep={(kept) => keepPaper({ test: kept ? { id: test.id, ...kept } : undefined })}
      {...frame}
    />
  );
  const paper = {
    Listening: testPaper(listening),
    Reading: testPaper(reading),
    Writing: (
      <EssayPaper
        task="task2"
        question={MOCK_ESSAY_QUESTION}
        begun={begun.essay}
        onKeep={(essay) => keepPaper({ essay: essay ?? undefined })}
        {...frame}
      />
    ),
    Speaking: <InterviewPaper {...frame} />,
  }[current];

  const total = MODULES.reduce((sum, module) => sum + outline[module].minutes, 0);
  return (
    <Reveal
      stock={false}
      key={current}
      paper={paper}
      cover={(open) =>
        results.length === 0 ? (
          <Cover
            title="Full mock"
            facts={["All four papers", `${Math.floor(total / 60)} hours ${total % 60} minutes`, "one report at the end"]}
            notes={[
              "Each paper has its own clock, which starts when you open it. Rest between papers if you need to.",
              "Every paper is saved to your results as soon as it is marked.",
              `If you have to stop, your place is kept on this device for ${LONGEST_HOURS} hours.`,
              "Speaking needs a microphone. The camera is up to you.",
            ]}
            action={
              <Button size="lg" variant={unfinished ? "secondary" : "primary"} onClick={open}>
                {unfinished ? "Start a new one" : "Open Listening"}
              </Button>
            }
          >
            {unfinished && (
              <div className="mb-5">
                <UnderWay
                  title="You have a mock under way"
                  detail={[
                    `${MODULES[unfinished.results.length]} is next`,
                    unfinished.test || unfinished.essay
                      ? `, with ${timeLeft((unfinished.test ?? unfinished.essay)!.left).replace(" left", " left on it")}`
                      : "",
                    ". Starting a new one replaces it.",
                  ].join("")}
                  onCarryOn={() => {
                    setBegun(unfinished);
                    setResults(unfinished.results);
                    if (unfinished.results.length === 0) open();
                  }}
                  onDiscard={() => keep(null)}
                  onUndo={() => bringBack(unfinished)}
                />
              </div>
            )}
            {last && !unfinished && (
              <div className="mb-5 border-b">
                <MockRow mock={last} title="Your last mock" />
              </div>
            )}
            <OrderOfTheDay outline={outline} results={unfinished?.results ?? results} />
          </Cover>
        ) : (
          <BetweenPapers outline={outline} results={results} next={current} onOpen={open} onEnd={() => keep(null)} />
        )
      }
    />
  );
}

function OrderOfTheDay({ outline, results }: { outline: Outline; results: (Marked | null)[] }) {
  return (
    <ol>
      {MODULES.map((module, i) => {
        const finished = i < results.length;
        return (
          <li
            key={module}
            aria-current={i === results.length ? "step" : undefined}
            data-paper={module}
            className={cn(
              "grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-0.5 px-5 py-4 first:rounded-t-[4px] last:rounded-b-[4px] sm:min-h-[76px]",
              // A finished paper has gone in: its booklet gives way to the white underneath.
              finished ? "border-x border-b first:border-t" : "on-stock",
            )}
          >
            <span className={cn("text-[22px] font-medium tracking-[-0.025em]", finished && "text-soft")}>{module}</span>
            <span className="order-last col-span-2 text-[15px] text-soft">{outline[module].content}</span>
            <span className="flex h-6 items-center text-[15px]">
              {!finished ? `${outline[module].minutes} min` : results[i] ? <Mark correct delay={200} /> : "Not marked"}
              {finished && results[i] && <span className="sr-only">Marked and saved</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** The pause between two papers. Nothing is timed here. */
function BetweenPapers({
  outline,
  results,
  next,
  onOpen,
  onEnd,
}: {
  outline: Outline;
  results: (Marked | null)[];
  next: Module;
  onOpen: () => void;
  onEnd: () => void;
}) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  useLeaveGuard(() => setLeaving(true));
  const previous = MODULES[results.length - 1];
  return (
    <div data-exam className="fixed inset-0 z-40 overflow-y-auto bg-page">
      <div className="mx-auto grid min-h-full max-w-[640px] content-center px-4 py-10">
        <h1 className="display text-[48px] sm:text-[72px]">Pens down.</h1>
        <p className="mt-3 text-[17px] leading-normal text-soft">
          {results.at(-1) ? `${previous} is marked and saved.` : `${previous} wasn’t marked.`} Your bands come at the end, as on the real
          report. Take a breath: nothing is being timed.
        </p>
        <div className="mt-9">
          <OrderOfTheDay outline={outline} results={results} />
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2 max-sm:flex-col-reverse">
          <Button variant="ghost" size="lg" onClick={() => setLeaving(true)}>
            Stop here
          </Button>
          <Button size="lg" onClick={onOpen}>
            Open {next}
          </Button>
        </div>
      </div>
      <Dialog
        open={leaving}
        title="Stop here for now?"
        body={`Your place is kept on this device for ${LONGEST_HOURS} hours from when you began. If you end the mock instead, the papers you have handed in stay in your results, but there will be no overall report.`}
        onClose={() => setLeaving(false)}
      >
        <Button
          variant="ghost"
          onClick={() =>
            whenOnline(() => {
              onEnd();
              router.replace("/records");
            })
          }
        >
          End the mock
        </Button>
        <Button variant="secondary" onClick={() => whenOnline(() => router.replace("/dashboard"))}>
          Leave for now
        </Button>
        <Button onClick={() => setLeaving(false)}>Carry on</Button>
      </Dialog>
    </div>
  );
}
