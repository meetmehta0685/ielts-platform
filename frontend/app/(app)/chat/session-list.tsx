"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatDate } from "@/lib/utils";
import type { ChatSession } from "./sessions";

export function SessionList({ sessions }: { sessions: ChatSession[] }) {
  const pathname = usePathname();
  if (sessions.length === 0) {
    return <p className="px-3 text-[15px] text-soft">No conversations yet. Your first question starts one.</p>;
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {sessions.map(({ id, title, updated_at }) => (
        <li key={id}>
          <Link
            href={`/chat/${id}`}
            aria-current={pathname === `/chat/${id}` ? "page" : undefined}
            className="flex items-baseline justify-between gap-3 rounded-md px-3 py-2.5 text-[15px] transition-colors hover:bg-panel aria-[current]:bg-panel-strong aria-[current]:font-medium"
          >
            <span className="truncate">{title}</span>
            <span className="shrink-0 text-[13px] font-normal text-soft">{formatDate(updated_at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
