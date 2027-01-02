import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toasts";
import { plural } from "@/lib/utils";

/** How much time a kept paper has left, in words. */
export const timeLeft = (seconds: number) => (seconds ? `${plural(Math.ceil(seconds / 60), "minute")} left` : "out of time");

/** On a cover: a paper begun earlier on this device, to carry on with or throw away. */
export function UnderWay({
  title,
  detail,
  children,
  onCarryOn,
  onDiscard,
  onUndo,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
  onCarryOn: () => void;
  onDiscard: () => void;
  onUndo: () => void;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="animate-settle border-b pt-3 pb-5">
      <h2 id={id} className="text-[19px] font-semibold tracking-[-0.015em]">
        {title}
      </h2>
      <p className="mt-1 text-[15px] leading-snug text-pretty text-soft">{detail}</p>
      {children}
      <div className="mt-4 flex gap-2">
        <Button onClick={onCarryOn}>Carry on</Button>
        <Button
          variant="ghost"
          onClick={() => {
            onDiscard();
            toast("Thrown away.", { duration: 10_000, action: { label: "Undo", onAction: onUndo } });
          }}
        >
          Throw it away
        </Button>
      </div>
    </section>
  );
}
