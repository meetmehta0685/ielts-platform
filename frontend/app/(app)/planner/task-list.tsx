"use client";

import Link from "next/link";
import { IconChevronRight } from "@tabler/icons-react";
import { Dot } from "@/components/dot";
import { taskPage, type planProgress } from "@/lib/plan";

type Task = ReturnType<typeof planProgress>["current"]["tasks"][number];

/** A week's tasks, to tick off, each with a way to the page it is done on. */
export function TaskList({ tasks, onToggle }: { tasks: Task[]; onToggle: (key: string) => void }) {
  return (
    <ul>
      {tasks.map((task) => {
        const page = taskPage(task.label);
        return (
          <li key={task.key} className="flex items-start">
            <label className="relative grid min-h-11 flex-1 grid-cols-[20px_minmax(0,1fr)] gap-3 rounded-cell py-2.5 text-[16px] leading-snug transition-colors duration-200 has-checked:text-soft">
              <input type="checkbox" checked={task.done} onChange={() => onToggle(task.key)} className="dot-input" />
              <Dot check className="mt-px" />
              <span className="wrap-anywhere">{task.label}</span>
            </label>
            {page && (
              <Link
                href={page.href}
                aria-label={`Open ${page.name}`}
                title={`Open ${page.name}`}
                className="-mr-3 grid size-11 shrink-0 place-items-center rounded-full text-control transition-colors hover:bg-wash hover:text-ink"
              >
                <IconChevronRight aria-hidden className="size-4" />
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
