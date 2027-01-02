"use client";

import { useRef } from "react";
import { IconMinus, IconPlus } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Study hours a day: typed, or stepped up and down. */
export function HoursField({ defaultValue }: { defaultValue: number }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="icon" aria-label="One hour less" onClick={() => input.current?.stepDown()}>
        <IconMinus aria-hidden />
      </Button>
      <Input
        ref={input}
        id="hours"
        type="number"
        inputMode="numeric"
        name="study_hours_per_day"
        min={1}
        max={24}
        defaultValue={defaultValue}
        required
        className="w-20 [appearance:textfield] text-center text-[20px] font-semibold tabular-nums [&::-webkit-inner-spin-button]:appearance-none"
      />
      <Button variant="secondary" size="icon" aria-label="One hour more" onClick={() => input.current?.stepUp()}>
        <IconPlus aria-hidden />
      </Button>
    </div>
  );
}
