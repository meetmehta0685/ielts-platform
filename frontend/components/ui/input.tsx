import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const fieldClass =
  "w-full min-w-0 rounded-md border border-input bg-sheet px-3 text-[15px] text-ink transition-[border-color] outline-none placeholder:text-soft/80 hover:border-line-strong focus-visible:border-brand disabled:opacity-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, "h-10", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(fieldClass, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldClass, "block min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Field({ label, hint, children }: { label: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium text-ink">
      {label}
      {children}
      {hint && <span className="text-[13px] font-normal text-soft">{hint}</span>}
    </label>
  );
}
