import Link from "next/link";
import type { ReactNode } from "react";
import { MODULE_COLOR, type Module } from "@/lib/bands";
import { cn } from "@/lib/utils";

/** The product mark: a band-score cell, the box an IELTS result is printed in. */
export function ProductMark() {
  return (
    <span
      aria-hidden
      className="inline-flex size-7 items-center justify-center rounded-[7px] bg-brand font-display text-base text-white"
    >
      9
    </span>
  );
}

export function BrandLink({ href, className }: { href: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 text-[15px] font-medium", className)}>
      <ProductMark />
      IELTS Prep
    </Link>
  );
}

export function PageTitle({ title, lead }: { title: ReactNode; lead?: ReactNode }) {
  return (
    <div className="max-w-[760px]">
      <h1 className="font-display text-[32px] text-balance sm:text-[44px]">{title}</h1>
      {lead && <p className="mt-3 text-[17px] text-soft">{lead}</p>}
    </div>
  );
}

/** The centred working column of every signed-in page, headed by its title and actions. */
export function Page({
  title,
  lead,
  actions,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1132px] px-4 pt-8 pb-16 sm:px-6 lg:pt-[72px] lg:pb-24 print:pt-0">
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-[50px]">
        <PageTitle title={title} lead={lead} />
        {actions && <div className="flex shrink-0 flex-wrap gap-2 print:hidden">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

/** One tonal tile with its title and an optional note on the right. */
export function Panel({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl bg-panel p-5 sm:p-6", className)}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {aside && <div className="text-sm text-soft">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** What went wrong and what to do about it. */
export function ErrorNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="animate-settle rounded-2xl bg-bad-tint p-4 text-[15px] leading-relaxed">
      <p className="font-medium text-bad">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div aria-hidden className={cn("h-1.5 overflow-hidden rounded-full bg-panel-strong", className)}>
      <div
        className="h-full rounded-full bg-brand transition-[width]"
        style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%` }}
      />
    </div>
  );
}

export function ModuleName({ module }: { module: Module }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className={cn("size-2 rounded-full", MODULE_COLOR[module])} />
      {module}
    </span>
  );
}
