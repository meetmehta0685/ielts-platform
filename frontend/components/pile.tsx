import Link from "next/link";
import type { CSSProperties } from "react";
import { MODULES, type Module } from "@/lib/bands";
import { cn } from "@/lib/utils";
import { Ruler } from "./band";

const TILT = ["-4deg", "-1.5deg", "1.5deg", "4deg"];
const TIMES: Record<Module, string> = { Listening: "30 min", Reading: "60 min", Writing: "60 min", Speaking: "14 min" };

/** The four papers as they wait on the desk. Each opens its own page. */
export function Pile({ signedIn, className }: { signedIn: boolean; className?: string }) {
  return (
    <ul className={cn("pile", className)}>
      {MODULES.map((module, i) => (
        <li key={module} data-paper={module} style={{ "--i": i, "--r": TILT[i] } as CSSProperties}>
          <Link
            href={signedIn ? `/${module.toLowerCase()}` : "/auth/signup"}
            className="[--color-tick:rgb(0_0_0/0.28)] [--tone:var(--color-ink)]"
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-[calc(var(--w)*0.125)] leading-none font-medium tracking-[-0.04em]">{module}</span>
              <span className="text-[13px] max-sm:hidden">{TIMES[module]}</span>
            </span>
            <Ruler band={6.5} target={7} className="mt-auto h-7 [&>span:nth-child(even)]:max-sm:hidden" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
