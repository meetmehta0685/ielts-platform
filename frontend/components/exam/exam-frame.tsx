"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ProductMark } from "@/components/page";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useCountdown } from "@/hooks/use-countdown";
import { useMounted } from "@/hooks/use-mounted";
import { errorMessage, type Marked } from "@/lib/client";
import { cn, formatClock } from "@/lib/utils";
import { Dialog } from "./dialog";

const TEXT_SIZES = { small: 15, standard: 17, large: 20 };
type TextSize = keyof typeof TEXT_SIZES;

/** What every paper needs besides its own content. */
export type PaperProps = {
  /** The line under the paper's name, such as the test's title. */
  context: string;
  onMarked: (marked: Marked) => void;
  /** Mock test only: move on with this paper unmarked. */
  onSkip?: () => void;
};

type Status = "working" | "leaving" | "submitting" | "marking" | { failed: string };

/**
 * A paper as the computer-delivered test shows it: the clock, a text size control, Exit and Submit.
 * It submits when the time runs out, and stays on its marking screen once marked, so `onMarked`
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
  children,
}: PaperProps & {
  name: string;
  minutes: number;
  /** Asked about before submitting, such as questions left blank. */
  warning?: string | false;
  onSubmit: () => Promise<Marked>;
  children: ReactNode;
}) {
  const router = useRouter();
  const mounted = useMounted();
  const [status, setStatus] = useState<Status>("working");
  const [showClock, setShowClock] = useState(true);
  const [textSize, setTextSize] = useState<TextSize>("standard");
  const failed = typeof status === "object" && status.failed;
  const marking = status === "marking";

  const submit = async () => {
    setStatus("marking");
    try {
      const marked = await onSubmit();
      if (mounted.current) onMarked(marked);
    } catch (error) {
      setStatus({ failed: errorMessage(error) });
    }
  };
  const [left] = useCountdown(minutes * 60, !marking && !failed, submit);
  const resume = () => setStatus((current) => (current === "marking" ? current : "working"));

  return (
    <div data-exam className="fixed inset-0 z-40 flex flex-col bg-chrome">
      <header className="grid h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden sm:inline-flex">
            <ProductMark />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[15px] font-medium">{name}</p>
            <p className="hidden truncate text-[13px] text-soft sm:block">{context}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowClock(!showClock)}
          title={showClock ? "Hide the time" : "Show the time"}
          aria-label={showClock ? `Time left ${formatClock(left)}` : "Time left, hidden"}
          className={cn(
            "rounded-sm px-2 text-[26px] font-medium tabular-nums hover:bg-panel-hover sm:text-[30px]",
            left <= 300 && "text-bad"
          )}
        >
          {showClock ? formatClock(left) : "–:––"}
        </button>

        <div className="flex items-center justify-end gap-2">
          <div className="hidden lg:block">
            <SegmentedControl
              size="sm"
              label="Text size"
              value={textSize}
              onChange={setTextSize}
              options={[
                { value: "small", label: <span className="text-[13px]">A</span>, ariaLabel: "Small" },
                { value: "standard", label: "A", ariaLabel: "Standard" },
                { value: "large", label: <span className="text-lg">A</span>, ariaLabel: "Large" },
              ]}
            />
          </div>
          <Button variant="ghost" className="px-3" onClick={() => setStatus("leaving")} disabled={marking}>
            Exit
          </Button>
          <Button variant="accent" onClick={() => (warning ? setStatus("submitting") : submit())} disabled={marking}>
            Submit
          </Button>
        </div>
      </header>

      <main className="relative min-h-0 flex-1 overflow-hidden bg-sheet sm:mx-2 sm:mb-2 sm:rounded-2xl sm:shadow-tile">
        <div inert={marking} className="h-full overflow-y-auto" style={{ fontSize: TEXT_SIZES[textSize] }}>
          {children}
        </div>
        {marking && (
          <div className="absolute inset-0 flex items-center justify-center bg-sheet/90">
            <p role="status" className="animate-pending text-[17px] font-medium">
              Marking your answers…
            </p>
          </div>
        )}
      </main>

      {status === "leaving" && (
        <Dialog
          title="Leave this paper?"
          body="It will not be marked or saved. Papers you have already submitted stay in your results."
          onClose={resume}
        >
          <Button type="submit" variant="secondary">
            Keep going
          </Button>
          <Button onClick={() => router.push("/dashboard")}>Leave</Button>
        </Dialog>
      )}
      {status === "submitting" && (
        <Dialog title="Submit your answers?" body={warning} onClose={resume}>
          <Button type="submit" variant="secondary">
            Keep going
          </Button>
          <Button variant="accent" onClick={submit}>
            Submit now
          </Button>
        </Dialog>
      )}
      {failed && (
        <Dialog title="This paper was not marked." body={failed} onClose={resume}>
          <Button type="submit" variant="ghost">
            Back to the paper
          </Button>
          {onSkip && (
            <Button variant="secondary" onClick={onSkip}>
              Skip it
            </Button>
          )}
          <Button variant="accent" onClick={submit}>
            Try again
          </Button>
        </Dialog>
      )}
    </div>
  );
}
