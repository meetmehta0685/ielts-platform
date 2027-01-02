"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatDate } from "@/lib/utils";
import type { ChatSession } from "./sessions";

export function SessionList({ sessions }: { sessions: ChatSession[] }) {
  const pathname = usePathname();
  if (sessions.length === 0) {
    return (
      <p className="px-5 py-3 lg:px-3 text-[15px] leading-relaxed text-soft">
        Nothing yet. What you ask is kept here, so you can come back to it.
      </p>
    );
  }
  return (
    <ul>
      {sessions.map(({ id, title, updated_at }) => (
        <li key={id}>
          <Link
            href={`/chat/${id}`}
            aria-current={pathname === `/chat/${id}` ? "page" : undefined}
            className="group relative flex min-h-11 items-baseline justify-between gap-3 px-5 py-2.5 text-[15px] leading-snug text-soft transition-colors hover:text-ink aria-[current]:bg-wash aria-[current]:text-ink lg:rounded-lg lg:px-3"
          >
            <span className="line-clamp-2 min-w-0 wrap-anywhere">{title}</span>
            <span className="shrink-0 text-[13px] font-normal text-soft">{formatDate(updated_at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
