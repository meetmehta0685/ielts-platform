import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { SessionList } from "./session-list";
import { loadSessions } from "./sessions";

export const metadata: Metadata = { title: "Ask the mentor" };

export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[calc(100dvh-48px)] lg:h-[calc(100dvh-16px)]">
      <aside aria-label="Conversations" className="hidden w-[264px] shrink-0 flex-col border-r lg:flex">
        <div className="flex h-14 shrink-0 items-center justify-between border-b px-5">
          <h2 className="text-[15px] font-semibold">Conversations</h2>
          <ButtonLink href="/chat" variant="secondary" size="sm">
            <Plus />
            New
          </ButtonLink>
        </div>
        <div className="overflow-y-auto p-3">
          <SessionList sessions={await loadSessions()} />
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
