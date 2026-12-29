"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { toast } from "sonner";
import { MODULE_COLOR, type Module } from "@/lib/bands";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { ProductMark } from "./page";

const NAV: { heading: string; items: { href: string; label: string; module?: Module }[] }[] = [
  {
    heading: "Your prep",
    items: [
      { href: "/dashboard", label: "Home" },
      { href: "/planner", label: "Study plan" },
      { href: "/records", label: "Results" },
    ],
  },
  {
    heading: "Practise",
    items: [
      { href: "/writing", label: "Writing", module: "Writing" },
      { href: "/speaking", label: "Speaking", module: "Speaking" },
      { href: "/reading", label: "Reading", module: "Reading" },
      { href: "/listening", label: "Listening", module: "Listening" },
      { href: "/chat", label: "Ask the mentor" },
    ],
  },
  { heading: "Exam day", items: [{ href: "/simulator", label: "Full mock test" }] },
];

/**
 * The signed-in frame: a grey sidebar beside the page's white sheet. On phones it becomes a menu.
 * While an exam paper (`data-exam`) is open, the navigation is out of reach.
 */
export function AppShell({ name, children }: { name: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const currentLabel = NAV.flatMap((group) => group.items).find((item) => isCurrent(item.href))?.label;

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) return toast.error(error.message);
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <div
      onKeyDown={(event) => event.key === "Escape" && setMenuOpen(false)}
      className="group/shell min-h-dvh bg-chrome lg:flex print:bg-transparent"
    >
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between bg-chrome px-4 group-has-data-exam/shell:hidden lg:hidden print:hidden">
        <Link href="/dashboard" aria-label="IELTS Prep home" onClick={() => setMenuOpen(false)}>
          <ProductMark />
        </Link>
        <span className="text-[15px] font-medium">{currentLabel}</span>
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-label="Menu"
          className="-mr-2 inline-flex size-10 items-center justify-center rounded-full hover:bg-panel-hover"
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </header>

      <div
        className={cn(
          "fixed inset-x-0 top-12 bottom-0 z-20 flex-col gap-8 overflow-y-auto bg-chrome px-3 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[228px] lg:shrink-0 lg:group-has-data-exam/shell:hidden print:hidden",
          menuOpen ? "flex" : "hidden"
        )}
      >
        <Link href="/dashboard" className="hidden items-center gap-2.5 px-3 text-[15px] font-medium lg:flex">
          <ProductMark />
          IELTS Prep
        </Link>
        <nav aria-label="App" className="flex flex-col gap-6">
          {NAV.map((group) => (
            <div key={group.heading}>
              <p className="mb-1.5 px-3 text-[13px] font-medium text-soft">{group.heading}</p>
              <ul className="flex flex-col gap-0.5">
                {group.items.map(({ href, label, module }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={isCurrent(href) ? "page" : undefined}
                      className="flex h-9 items-center gap-2.5 rounded-md px-3 text-[15px] text-ink/75 transition-colors hover:bg-panel-hover hover:text-ink aria-[current]:bg-sheet aria-[current]:font-medium aria-[current]:text-ink aria-[current]:shadow-tile"
                    >
                      {module && <span aria-hidden className={cn("size-2 rounded-full", MODULE_COLOR[module])} />}
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 px-3">
          <span
            aria-hidden
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
          >
            {name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{name}</p>
            <button type="button" onClick={signOut} className="text-[13px] text-soft hover:text-ink hover:underline">
              Sign out
            </button>
          </div>
        </div>
      </div>

      <div className="min-w-0 flex-1 lg:py-2 lg:pr-2 print:p-0">
        <main className="min-h-[calc(100dvh-48px)] bg-sheet lg:min-h-full lg:rounded-2xl lg:shadow-tile print:shadow-none">{children}</main>
      </div>
    </div>
  );
}
