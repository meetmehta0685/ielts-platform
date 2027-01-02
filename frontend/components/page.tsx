import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** The mark: a circle, half filled in. */
export function ProductMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={cn("size-[18px] shrink-0", className)}>
      <circle cx="10" cy="10" r="8.75" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M10 1.25a8.75 8.75 0 0 0 0 17.5z" fill="currentColor" />
    </svg>
  );
}

export function BrandLink({ href, className }: { href: string; className?: string }) {
  return (
    <Link
      href={href}
      translate="no"
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap gap-2 text-[17px] font-semibold tracking-[-0.02em]",
        className,
      )}
    >
      <ProductMark />
      {BRAND}
    </Link>
  );
}

const column = "mx-auto w-full max-w-[1040px] px-5 sm:px-10 print:px-2 print:py-0";

/**
 * The working column of every signed-in page, headed by its title and actions. With a `banner`, such as a
 * result's band, the head is set on the paper's own colour and runs the full width.
 */
export function Page({
  title,
  lead,
  actions,
  banner,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  banner?: ReactNode;
  children?: ReactNode;
}) {
  const head = (
    <div
      className={cn("flex flex-col gap-5 lg:flex-row lg:justify-between", banner ? "mb-8 lg:items-start" : "mb-10 lg:mb-12 lg:items-end")}
    >
      <div className="min-w-0 max-w-[640px]">
        <h1 className={cn("title wrap-anywhere", banner ? "text-[28px]" : "text-[34px] sm:text-[42px]")}>{title}</h1>
        {lead && (
          <div className={cn("leading-normal text-pretty wrap-anywhere text-soft", banner ? "mt-1.5 text-[16px]" : "mt-2.5 text-[17px]")}>
            {lead}
          </div>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2 print:hidden">{actions}</div>}
    </div>
  );
  if (!banner) {
    return (
      <div className={cn(column, "pt-8 pb-16 lg:pt-16 lg:pb-28")}>
        {head}
        {children}
      </div>
    );
  }
  return (
    <>
      <div className="on-stock print:bg-transparent">
        <div className={cn(column, "pt-8 pb-9 lg:pt-10 lg:pb-10 print:py-0")}>
          {head}
          {banner}
        </div>
      </div>
      <div className={cn(column, "pt-10 pb-16 lg:pt-14 lg:pb-28 print:pt-8")}>{children}</div>
    </>
  );
}

/** A titled part of a page, set off by a hairline. */
export function Section({
  title,
  aside,
  children,
  className,
}: {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 border-t pt-5", className)}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
        {aside && <div className="text-[15px] text-soft">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** What went wrong and what to do about it. */
export function ErrorNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="animate-settle rounded-cell bg-accent-tint px-4 py-3 text-[15px] leading-relaxed">
      <p className="font-semibold text-accent">{title}</p>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}
