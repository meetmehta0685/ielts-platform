import type { ReactNode } from "react";
import { Resizable, ResizableHandle, ResizablePanel } from "@ui-sdk/react/resizable";
import { Choice } from "@/components/ui/choice";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

type Pane = { label: string; content: ReactNode };

/**
 * The question paper beside the answers, each scrolling on its own, with a divider to drag.
 * Phones show one at a time and keep the other's scroll position.
 */
export function SplitPane({
  left,
  right,
  shown,
  onShow,
}: {
  left: Pane;
  right: Pane;
  shown: "left" | "right";
  onShow: (pane: "left" | "right") => void;
}) {
  const wide = useMediaQuery("(min-width: 1024px)");

  const pane = ({ label, content }: Pane, className: string) => (
    <section aria-label={label} className={cn("h-full overflow-y-auto overscroll-contain px-5 py-7 sm:px-9 lg:py-10", className)}>
      <div className="mx-auto flex min-h-full max-w-[64ch] flex-col">{content}</div>
    </section>
  );

  if (wide) {
    return (
      <Resizable className="h-full">
        <ResizablePanel defaultSize={50} minSize={30} className="min-w-0 bg-page">
          {pane(left, "")}
        </ResizablePanel>
        <ResizableHandle
          aria-label={`Resize the ${left.label.toLowerCase()}`}
          className="group relative z-10 w-px bg-line transition-colors focus-visible:bg-ink data-dragging:bg-ink"
        >
          <span className="absolute top-1/2 left-1/2 flex h-9 w-3.5 -translate-1/2 items-center justify-center rounded-full border border-line bg-page transition-[scale,border-color] group-data-hovering:border-ink group-data-dragging:scale-y-90 group-data-dragging:border-ink">
            <span className="h-3.5 w-px bg-control" />
          </span>
        </ResizableHandle>
        <ResizablePanel defaultSize={50} minSize={30} className="min-w-0">
          {pane(right, "")}
        </ResizablePanel>
      </Resizable>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 justify-center border-b px-5 py-2">
        <Choice
          label="Show"
          value={shown}
          onChange={onShow}
          options={[
            { value: "left", label: left.label },
            { value: "right", label: right.label },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1">
        {pane(left, cn("bg-page", shown === "right" && "hidden"))}
        {pane(right, shown === "left" ? "hidden" : "")}
      </div>
    </div>
  );
}
