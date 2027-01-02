"use client";

import { usePathname } from "next/navigation";
import { Ruler, RulerNumbers } from "@/components/band";
import { Page } from "@/components/page";
import { paperAt } from "@/components/paper";

/**
 * The page's outline, while it is fetched. A paper's own page starts as its colour and its name, and a result as
 * the empty scale its band is about to land on.
 */
export default function Loading() {
  const path = usePathname();
  const paper = paperAt(path);
  if (paper && path.lastIndexOf("/") === 0) {
    return (
      <div role="status" aria-label="Loading" className="on-stock min-h-[calc(100dvh-116px)] lg:min-h-dvh">
        <div className="mx-auto w-full max-w-[1200px] px-5 pt-8 sm:px-10 lg:pt-14 xl:px-14">
          <p className="display -ml-[0.05em] text-[64px] sm:text-[96px] xl:text-[124px]">{paper}</p>
        </div>
      </div>
    );
  }
  const report = path.startsWith("/simulator/");
  if (paper || report) {
    const scale = (
      <div role="status" aria-label="Loading" className="grid items-end gap-x-12 gap-y-6 sm:grid-cols-[auto_minmax(0,1fr)]">
        <span aria-hidden className="display invisible -ml-1.5 text-[128px] leading-[0.8] sm:text-[168px]">
          0.0
        </span>
        <div>
          <p className="mb-5 text-[19px]">&nbsp;</p>
          <Ruler band={null} arrival="blank" className="h-12" />
          <div className="mt-2">
            <RulerNumbers />
          </div>
        </div>
      </div>
    );
    return report ? (
      <Page title="Your mock report" lead={<>&nbsp;</>}>
        {scale}
      </Page>
    ) : (
      <Page title={<>&nbsp;</>} lead={<>&nbsp;</>} banner={scale} />
    );
  }
  return (
    <Page title={<span className="block h-[1em] w-[min(340px,70vw)] animate-blink rounded-cell bg-wash-strong" />}>
      <div role="status" aria-label="Loading" className="border-y">
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="flex h-16 animate-blink items-center border-b last:border-0"
            style={{ animationDelay: `${row * 120}ms` }}
          >
            <span className="h-3.5 rounded-full bg-wash-strong" style={{ width: `${58 - row * 9}%` }} />
          </div>
        ))}
      </div>
    </Page>
  );
}
