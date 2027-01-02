import type { Metadata } from "next";
import { IconPlus } from "@tabler/icons-react";
import { ButtonLink } from "@/components/ui/button";
import { SessionList } from "./session-list";
import { loadSessions } from "./sessions";

export const metadata: Metadata = { title: "Mentor" };

export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[calc(100dvh-56px-60px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] lg:h-dvh">
      <div className="min-w-0 flex-1 bg-page">{children}</div>
      <aside aria-label="Your questions" className="hidden w-[272px] shrink-0 flex-col border-l px-3 lg:flex">
        <div className="flex h-16 shrink-0 items-center justify-between pl-3">
          <h2 className="label">Asked before</h2>
          <ButtonLink href="/chat" variant="secondary" size="sm">
            <IconPlus aria-hidden />
            New
          </ButtonLink>
        </div>
        <div className="overflow-y-auto overscroll-contain py-2">
          <SessionList sessions={await loadSessions()} />
        </div>
      </aside>
    </div>
  );
}
