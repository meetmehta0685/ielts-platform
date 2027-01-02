"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ProductMark } from "@/components/page";
import { Loader } from "@/components/mark";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useCountdown } from "@/hooks/use-countdown";
import { useLeaveGuard } from "@/hooks/use-leave-guard";
import { useMounted } from "@/hooks/use-mounted";
import { whenOnline } from "@/lib/leave";
import { errorMessage, type Marked } from "@/lib/client";
import { MODULES } from "@/lib/bands";
import { cn, formatClock, plural } from "@/lib/utils";

const TEXT_SIZES = [
  { name: "Small text", size: 16, glyph: "text-[13px]" },
  { name: "Standard text", size: 18, glyph: "text-[16px]" },
  { name: "Large text", size: 21, glyph: "text-[20px]" },
];

// Kept on the device, so nobody has to set it again with the clock running. A paper only ever opens in the browser.
const TEXT_SIZE_KEY = "text-size";
const readTextSize = () => {
  try {
    const saved = Number(localStorage.getItem(TEXT_SIZE_KEY) ?? 1);
    return saved in TEXT_SIZES ? saved : 1;
  } catch {
    return 1;
  }
};
const saveTextSize = (size: number) => {
  try {
    localStorage.setItem(TEXT_SIZE_KEY, String(size));
  } catch {}
};

/** What every paper needs besides its own content. */
export type PaperProps = {
  /** The line under the paper's name, such as the test's title. */
  context: string;
  onMarked: (marked: Marked) => void;
  /** Mock test only: move on with this paper unmarked. */
  onSkip?: () => void;
  /** Mock test only: how long the mock can be come back to, once there is something to come back to. */
  placeKept?: string;
};

type Status = "working" | "leaving" | "submitting" | "short" | "marking" | { failed: string };

/**
 * A paper as the computer-delivered test shows it: the clock, a text size control, Leave and Hand in.
 * It hands itself in when the time runs out, and stays on its marking screen once marked, so `onMarked`
 * moves the learner on.
 */
export function ExamFrame({
  name,
  context,
  minutes,
  warning,
  onSubmit,
  onMarked,
  onSkip,
  placeKept,
  unmarkable,
  over = false,
  paused = false,
  onRestart,
  startAt,
  keeps = false,
  footer,
  children,
}: PaperProps & {
  name: string;
  minutes: number;
  /** Asked about before handing in, such as questions left blank. */
  warning?: string | false;
  onSubmit: () => Promise<Marked>;
  /** Why there is too little here to mark, for as long as that is so. Handing in explains it instead of failing. */
  unmarkable?: string | false;
  /** No more can be added, even with time left, as when an interview has been cut off. */
  over?: boolean;
  /** Stops the clock while the learner has nothing they can do. */
  paused?: boolean;
  /** Starts the paper again, clock and all. */
  onRestart?: () => void;
  /** Seconds left, when carrying on with a paper begun earlier. */
  startAt?: number;
  /** The work so far is kept on this device, so leaving doesn't lose it. */
  keeps?: boolean;
  /** Stays in reach below the paper, such as the question numbers. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const mounted = useMounted();
  const [status, setStatus] = useState<Status>("working");
  const [showClock, setShowClock] = useState(true);
  const [textSize, setTextSize] = useState(readTextSize);
  const failed = typeof status === "object" && status.failed;
  const marking = status === "marking";

  const submit = async () => {
    if (unmarkable) return setStatus("short");
    setStatus("marking");
    try {
      const marked = await onSubmit();
      if (mounted.current) onMarked(marked);
    } catch (error) {
      setStatus({ failed: errorMessage(error) });
    }
  };
  const [left] = useCountdown(startAt ?? minutes * 60, !marking && !failed && !paused, submit);
  const quit = () => whenOnline(() => router.replace("/dashboard"));
  const resume = () => setStatus((current) => (current === "marking" ? current : "working"));

  useLeaveGuard(() => setStatus((current) => (current === "marking" ? current : "leaving")));
  // The clock is running, so the keyboard starts in the paper, not back at the top of the page.
  const sheet = useRef<HTMLDivElement>(null);
  // A question asked over the paper gives the focus back to the answer being written, never to the button that asked:
  // a space typed on the way back would press it.
  const lastUsed = useRef<HTMLElement>(null);
  const backToPaper = () => (lastUsed.current?.isConnected ? lastUsed.current : sheet.current);
  useEffect(() => {
    if (!sheet.current?.contains(document.activeElement)) sheet.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  const clock = formatClock(left);
  const running = !marking && !failed;
  const ended = over || left === 0;

  return (
    <div data-exam data-paper={MODULES.find((module) => name.startsWith(module))} className="fixed inset-0 z-40 flex flex-col bg-page">
      <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_auto] sm:grid-cols-[1fr_auto_1fr] min-h-16 items-center gap-2 border-b px-3 pt-[env(safe-area-inset-top)] sm:px-5">
        <div className="flex h-16 min-w-0 items-center gap-3 max-[359px]:sr-only">
          <ProductMark className="max-sm:hidden" />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-[15px] font-semibold">{name}</h1>
            <p className="truncate text-[13px] text-soft max-sm:hidden">{context}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowClock(!showClock)}
          title={showClock ? "Hide the clock" : "Show the clock"}
          aria-label={showClock ? `${clock} left. Hide the clock` : "Show the clock"}
          className="h-11 rounded-full px-4 text-[20px] max-sm:px-2.5 font-semibold tracking-[-0.01em] tabular-nums transition-colors hover:bg-wash max-[359px]:justify-self-start"
        >
          {showClock ? (
            <span className={cn("transition-colors duration-500", left <= 300 && "text-accent")}>{clock}</span>
          ) : (
            <span className="text-[15px] font-medium tracking-normal">
              <span className="max-sm:sr-only">Show </span>
              <span className="max-sm:capitalize">clock</span>
            </span>
          )}
        </button>

        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <div role="group" aria-label="Text size" className="mr-1 hidden items-center md:flex">
            {TEXT_SIZES.map(({ name: label, glyph }, i) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                aria-pressed={i === textSize}
                onClick={() => {
                  setTextSize(i);
                  saveTextSize(i);
                }}
                className={cn(
                  "size-9 rounded-full font-medium text-soft transition-colors hover:text-ink aria-pressed:bg-wash aria-pressed:text-ink",
                  glyph,
                )}
              >
                A
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="h-11 px-3" onClick={() => setStatus("leaving")} disabled={marking}>
            Leave
          </Button>
          <Button
            size="sm"
            className="h-11"
            onClick={() => (warning && !unmarkable ? setStatus("submitting") : submit())}
            disabled={marking}
          >
            Hand in
          </Button>
        </div>
        <p role="status" className="sr-only">
          {running && left === 600 && "Ten minutes left."}
          {running && left === 300 && "Five minutes left."}
          {running && left === 60 && "One minute left."}
        </p>
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={sheet}
          role="region"
          aria-label={`${name}, ${context}`}
          tabIndex={-1}
          inert={marking}
          onFocus={(event) => (lastUsed.current = event.target as HTMLElement)}
          className={cn("h-full overflow-y-auto outline-none transition-opacity duration-300", marking && "opacity-0")}
          style={{ "--exam-size": `${TEXT_SIZES[textSize].size}px` } as React.CSSProperties}
        >
          {children}
        </div>
        {marking && (
          <div className="absolute inset-0 grid place-items-center p-6">
            <div className="flex animate-settle flex-col items-center gap-5 text-center">
              <Loader />
              <div>
                <p role="status" className="title text-[24px]">
                  {left === 0 ? "Time’s up. Marking…" : "Marking your paper…"}
                </p>
                <p className="mt-2 text-[15px] text-soft">Usually under half a minute. Keep this page open.</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {footer && (
        <footer
          inert={marking}
          className={cn("shrink-0 border-t pb-[env(safe-area-inset-bottom)] transition-opacity", marking && "opacity-25")}
        >
          {footer}
        </footer>
      )}

      <Dialog
        open={status === "leaving"}
        title="Leave this paper?"
        body={
          keeps
            ? `What you have done stays on this device with the time you had left, so you can carry on later.${placeKept ? ` ${placeKept}` : ""}`
            : placeKept
              ? `You will have to start this paper again, but not the mock. ${placeKept}`
              : "Nothing is lost, since there is nothing on it yet."
        }
        onClose={resume}
        returnTo={backToPaper}
      >
        <Button variant="secondary" onClick={quit}>
          Leave it
        </Button>
        <Button onClick={resume}>Keep working</Button>
      </Dialog>
      <Dialog open={status === "submitting"} title="Hand it in now?" body={warning} onClose={resume} returnTo={backToPaper}>
        <Button variant="secondary" onClick={submit}>
          Hand in
        </Button>
        <Button onClick={resume}>Keep working</Button>
      </Dialog>
      <Dialog
        open={status === "short"}
        title={left === 0 ? "Time’s up, with too little to mark." : "There isn’t enough to mark yet."}
        body={unmarkable}
        onClose={resume}
        returnTo={backToPaper}
      >
        {onSkip ? (
          <Button variant="ghost" onClick={onSkip}>
            Skip this paper
          </Button>
        ) : (
          ended && (
            <Button variant="ghost" onClick={quit}>
              Leave it
            </Button>
          )
        )}
        {ended && onRestart && <Button onClick={onRestart}>Start again</Button>}
        {!ended && <Button onClick={resume}>Keep working</Button>}
      </Dialog>
      <Dialog
        open={Boolean(failed)}
        title="That wasn’t marked."
        body={`${failed || ""} ${left > 0 && !over ? `Your work is still here, and you have ${plural(Math.ceil(left / 60), "minute")} left.` : "Your work is still here."}`}
        onClose={resume}
        returnTo={backToPaper}
      >
        <Button variant="ghost" onClick={resume}>
          Back to the paper
        </Button>
        {onSkip && (
          <Button variant="secondary" onClick={onSkip}>
            Skip it
          </Button>
        )}
        <Button onClick={submit}>Try again</Button>
      </Dialog>
    </div>
  );
}
