import Link from "next/link";
import type { ReactNode } from "react";
import { ProductMark } from "@/components/page";

/** The signed-out frame: the product mark above one white sheet holding the form. */
export function AuthPage({
  title,
  lead,
  footer,
  children,
}: {
  title: string;
  lead: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-chrome">
      <header className="flex h-16 items-center px-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[15px] font-medium">
          <ProductMark />
          IELTS Prep
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[452px] flex-1 flex-col px-4 pt-6 pb-16 sm:justify-center sm:pb-24">
        <div className="rounded-2xl bg-sheet p-6 shadow-tile sm:p-8">
          <h1 className="font-display text-[30px] sm:text-[36px]">{title}</h1>
          <p className="mt-3 mb-7 text-[15px] text-soft">{lead}</p>
          {children}
        </div>
        <div className="mt-5 text-center text-[15px] text-soft">{footer}</div>
      </main>
    </div>
  );
}
