import { useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";

type Pane = { label: string; content: ReactNode };

/** The question paper beside the answers, each scrolling on its own. Phones show one at a time. */
export function SplitPane({ left, right }: { left: Pane; right: Pane }) {
  const [shown, setShown] = useState<"left" | "right">("left");
  return (
    <div className="flex h-full flex-col lg:grid lg:grid-cols-2">
      <div className="flex shrink-0 justify-center border-b py-2.5 lg:hidden">
        <SegmentedControl
          label="Show"
          value={shown}
          onChange={setShown}
          options={[
            { value: "left", label: left.label },
            { value: "right", label: right.label },
          ]}
        />
      </div>
      <section
        aria-label={left.label}
        className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-10 lg:block lg:py-12", shown === "right" && "hidden")}
      >
        <div className="mx-auto max-w-[68ch]">{left.content}</div>
      </section>
      <section
        aria-label={right.label}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto bg-panel px-5 py-8 sm:px-10 lg:block lg:border-l lg:py-12",
          shown === "left" && "hidden"
        )}
      >
        <div className="mx-auto h-full max-w-[640px]">{right.content}</div>
      </section>
    </div>
  );
}
