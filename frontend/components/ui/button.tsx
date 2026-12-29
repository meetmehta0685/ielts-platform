import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  default: "bg-ink text-white hover:bg-ink-hover",
  accent: "bg-brand text-white hover:bg-brand-hover",
  secondary: "bg-panel-strong text-ink hover:bg-panel-hover",
  ghost: "text-ink hover:bg-panel-strong",
};
const SIZES = {
  sm: "h-8 rounded-sm px-3.5 text-sm",
  default: "h-10 rounded-md px-5 text-[15px]",
  lg: "h-12 rounded-lg px-6 text-base",
  icon: "size-10 rounded-md",
};

type Style = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES };

const buttonClass = ({ variant = "default", size = "default" }: Style, className?: string) =>
  cn(
    "inline-flex shrink-0 items-center justify-center gap-2 font-medium whitespace-nowrap select-none transition-[background-color,color,transform] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4",
    VARIANTS[variant],
    SIZES[size],
    className
  );

export function Button({ variant, size, className, ...props }: ComponentProps<"button"> & Style) {
  return <button type="button" className={buttonClass({ variant, size }, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Style) {
  return <Link className={buttonClass({ variant, size }, className)} {...props} />;
}
