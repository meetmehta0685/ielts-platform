import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const fieldClass =
  "w-full min-w-0 rounded-cell border border-control bg-page px-3.5 text-base text-ink transition-colors duration-150 hover:border-ink focus-visible:border-ink focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-ink";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldClass, "block min-h-24 py-3 leading-relaxed", className)} {...props} />;
}

export function Field({ label, hint, className, children }: { label: ReactNode; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-[15px] font-medium">{label}</span>
      {children}
      {hint && <span className="text-[14px] text-soft">{hint}</span>}
    </label>
  );
}
