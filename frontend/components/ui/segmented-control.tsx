import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A small set of choices shown side by side, built on native radio buttons. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
  size = "default",
}: {
  label: string;
  options: { value: T; label: ReactNode; ariaLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  size?: "default" | "sm";
}) {
  const name = useId();
  return (
    <fieldset
      aria-label={label}
      disabled={disabled}
      className="inline-flex max-w-full min-w-0 gap-[3px] overflow-x-auto [scrollbar-width:none] rounded-full bg-panel-strong p-[3px] disabled:opacity-60"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "relative inline-flex cursor-pointer items-center rounded-full whitespace-nowrap text-soft transition-colors hover:text-ink has-checked:bg-sheet has-checked:font-medium has-checked:text-ink has-checked:shadow-tile has-focus-visible:outline-2 has-focus-visible:outline-brand",
            size === "sm" ? "h-8 px-3.5 text-sm" : "h-10 px-2.5 text-sm sm:px-4 sm:text-[15px]"
          )}
        >
          <input
            type="radio"
            name={name}
            className="absolute inset-0 cursor-pointer appearance-none outline-none"
            aria-label={option.ariaLabel}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
