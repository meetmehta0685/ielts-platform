import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-ink text-white hover:bg-ink-hover",
  secondary: "bg-wash text-ink hover:bg-wash-strong",
  ghost: "text-ink hover:bg-wash",
};
const SIZES = {
  sm: "h-9 px-4 text-[15px]",
  default: "h-11 px-5 text-[15px]",
  lg: "h-12 px-6 text-[16px]",
  icon: "size-11",
};

type Style = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES };

const buttonClass = ({ variant = "primary", size = "default" }: Style, className?: string) =>
  cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none",
    "transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97] active:duration-75",
    "disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[18px] [&_svg]:shrink-0",
    VARIANTS[variant],
    SIZES[size],
    className,
  );

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & Style) {
  return <button type="button" className={buttonClass({ variant, size }, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Style) {
  return <Link className={buttonClass({ variant, size }, className)} {...props} />;
}
