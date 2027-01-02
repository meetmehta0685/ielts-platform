import type { ReactNode } from "react";
import { BrandLink } from "@/components/page";
import { Pile } from "@/components/pile";

/** The signed-out frame: the form, and on a wide screen the papers it leads to. */
export function AuthPage({ title, lead, footer, children }: { title: string; lead: string; footer: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-clip">
      <header className="flex h-16 items-center px-5 sm:px-8">
        <BrandLink href="/" />
      </header>
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 items-center justify-center gap-x-28 px-5 pt-4 pb-16 max-sm:items-start sm:pb-28 lg:justify-between">
        <div className="w-full max-w-[360px]">
          <h1 className="title text-[34px]">{title}</h1>
          <p className="mt-2 mb-8 text-[16px] leading-normal text-soft">{lead}</p>
          {children}
          <div className="mt-8 text-[15px] text-soft">{footer}</div>
        </div>
        <div aria-hidden inert className="max-lg:hidden">
          <Pile signedIn={false} />
        </div>
      </main>
    </div>
  );
}
