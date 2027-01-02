"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: ReactNode };

/**
 * A few choices side by side, with a pill that slides to the chosen one. Built on native radio buttons.
 * On the narrowest phones each choice takes only the width it needs, and the pill stays put.
 */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
  className,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  const name = useId();
  const index = options.findIndex((option) => option.value === value);
  return (
    <fieldset
      aria-label={label}
      disabled={disabled}
      className={cn("w-fit max-w-full max-[359px]:w-full rounded-full bg-wash p-1 transition-opacity disabled:opacity-50", className)}
    >
      <div className="relative grid auto-cols-fr grid-flow-col max-[359px]:auto-cols-auto">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 max-[359px]:hidden rounded-full bg-page shadow-[0_1px_3px_rgb(0_0_0/0.14)] transition-transform duration-250"
          style={{ width: `${100 / options.length}%`, transform: `translateX(${index * 100}%)` }}
        />
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex h-9 items-center justify-center rounded-full px-2 text-[14px] font-medium whitespace-nowrap text-soft transition-colors hover:text-ink has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-ink max-[359px]:px-1.5 max-[359px]:text-[13px] max-[359px]:has-checked:bg-page max-[359px]:has-checked:shadow-[0_1px_3px_rgb(0_0_0/0.14)] sm:px-4 sm:text-[15px] pointer-coarse:h-10"
          >
            <input
              type="radio"
              name={name}
              className="dot-input"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
