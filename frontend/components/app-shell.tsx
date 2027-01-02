"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  IconCalendar,
  IconChartBar,
  IconHome,
  IconMessageCircle,
  IconPencil,
  IconSearch,
  IconSelector,
  type TablerIcon,
} from "@tabler/icons-react";
import { Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandList } from "@ui-sdk/react/command";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
  type DialogController,
} from "@ui-sdk/react/dialog";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import { forgetDrafts } from "@/hooks/use-draft";
import { MODULES, type Module } from "@/lib/bands";
import { leave } from "@/lib/leave";
import { supabase } from "@/lib/supabase";
import { BrandLink } from "./page";
import { Booklet, paperAt } from "./paper";
import { toast } from "./ui/toasts";

/** A passage or recording, to be found by its title. */
type NamedPaper = { id: string; title: string; module: Module };

type Item = { href: string; label: string; paper?: Module | "Full mock" };

const TODAY: Item = { href: "/dashboard", label: "Today" };
const PLAN: Item = { href: "/planner", label: "Plan" };
const RESULTS: Item = { href: "/records", label: "Results" };
const MENTOR: Item = { href: "/chat", label: "Mentor" };
const PAPERS: Item[] = MODULES.map((module) => ({ href: `/${module.toLowerCase()}`, label: module, paper: module }));
const MOCK: Item = { href: "/simulator", label: "Full mock", paper: "Full mock" };

const GROUPS: { heading?: string; items: Item[] }[] = [
  { items: [TODAY, PLAN, RESULTS, MENTOR] },
  { heading: "Papers", items: [...PAPERS, MOCK] },
];

const TABS: [Item, TablerIcon][] = [
  [TODAY, IconHome],
  [PLAN, IconCalendar],
  [RESULTS, IconChartBar],
  [MENTOR, IconMessageCircle],
];

const COMMANDS: { heading: string; items: (Item & { keywords?: string[] })[] }[] = [
  {
    heading: "Sit a paper",
    items: [
      { href: "/listening", label: "Listening test", paper: "Listening" },
      { href: "/reading", label: "Reading test", paper: "Reading" },
      { href: "/writing?task=task1", label: "Writing Task 1", paper: "Writing", keywords: ["letter", "chart", "report"] },
      { href: "/writing?task=task2", label: "Writing Task 2", paper: "Writing", keywords: ["essay"] },
      { href: "/speaking?part=1", label: "Speaking Part 1", paper: "Speaking", keywords: ["interview"] },
      { href: "/speaking?part=2", label: "Speaking Part 2", paper: "Speaking", keywords: ["cue card", "long turn"] },
      { href: "/speaking?part=3", label: "Speaking Part 3", paper: "Speaking", keywords: ["discussion"] },
      { ...MOCK, keywords: ["exam", "simulator", "test"] },
    ],
  },
  {
    heading: "Go to",
    items: [
      { ...TODAY, keywords: ["home", "dashboard"] },
      { ...PLAN, keywords: ["study", "week", "tasks"] },
      { ...RESULTS, keywords: ["records", "history", "bands"] },
      { ...MENTOR, keywords: ["chat", "ask", "question"] },
      { href: "/complete-profile", label: "Exam details", keywords: ["target", "date", "settings", "profile"] },
    ],
  },
];

const menuClass = "popup m-0 min-w-[200px] rounded-xl border bg-page p-1 shadow-[0_12px_32px_rgb(0_0_0/0.12)]";
const menuItemClass =
  "flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] outline-none data-highlighted:bg-wash lg:h-10";

/** The signed-in frame: a list of pages beside the page, or tabs under it on a phone. An open exam paper (`data-exam`) hides both. */
export function AppShell({ name, papers, children }: { name: string; papers: NamedPaper[]; children: ReactNode }) {
  const pathname = usePathname();
  const [finder] = useState(() => createDialogController());
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="group/shell min-h-dvh lg:flex">
      <a
        href="#main"
        className="fixed top-2 left-2 z-50 -translate-y-16 rounded-full bg-ink px-5 py-3 font-semibold text-white focus-visible:translate-y-0 print:hidden"
      >
        Skip to the page
      </a>

      <header className="sticky top-0 z-30 flex h-[calc(56px+env(safe-area-inset-top))] items-center justify-between gap-2 bg-page px-5 pt-[env(safe-area-inset-top)] group-has-data-exam/shell:hidden lg:hidden print:hidden">
        <BrandLink href="/dashboard" />
        <div className="-mr-2 flex items-center">
          <DialogTrigger
            controller={finder}
            aria-label="Find a page"
            className="grid size-11 place-items-center rounded-full hover:bg-wash"
          >
            <IconSearch aria-hidden className="size-5" />
          </DialogTrigger>
          <CandidateMenu name={name}>
            <MenuTrigger aria-label={`Account: ${name}`} className="grid size-11 place-items-center rounded-full">
              <span aria-hidden className="grid size-8 place-items-center rounded-full bg-wash-strong text-[14px] font-semibold">
                {[...name][0].toUpperCase()}
              </span>
            </MenuTrigger>
          </CandidateMenu>
        </div>
      </header>

      <aside
        aria-label="Menu"
        className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col overflow-y-auto border-r px-3 py-5 group-has-data-exam/shell:hidden lg:flex print:hidden"
      >
        <BrandLink href="/dashboard" className="self-start px-3" />
        <DialogTrigger
          controller={finder}
          shortcut="mod+k"
          className="mt-4 flex h-9 items-center gap-2 rounded-lg bg-wash px-3 text-[15px] text-soft transition-colors hover:bg-wash-strong hover:text-ink"
        >
          <IconSearch aria-hidden className="size-4" />
          Find
          <DialogShortcut className="ml-auto text-[13px]" />
        </DialogTrigger>
        <nav aria-label="Main" className="mt-6 flex flex-col gap-7">
          {GROUPS.map(({ heading, items }, i) => (
            <div key={i}>
              {heading && <p className="label mb-1.5 px-3">{heading}</p>}
              <ul className="flex flex-col gap-px">
                {items.map(({ href, label, paper }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={isCurrent(href) ? "page" : undefined}
                      data-paper={paper}
                      className="flex h-9 items-center gap-3 rounded-lg px-3 text-[15px] text-soft transition-colors duration-100 hover:text-ink active:bg-wash-strong aria-[current]:bg-stock aria-[current]:font-medium aria-[current]:text-ink"
                    >
                      {paper && <Booklet paper={paper} />}
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <CandidateMenu name={name}>
          <MenuTrigger className="mt-auto flex h-11 min-w-0 shrink-0 items-center gap-2 rounded-lg px-3 text-left transition-colors hover:bg-wash">
            <span className="sr-only">Account: </span>
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{name}</span>
            <IconSelector aria-hidden className="size-4 shrink-0 text-soft" />
          </MenuTrigger>
        </CandidateMenu>
      </aside>

      <main
        id="main"
        tabIndex={-1}
        data-paper={paperAt(pathname)}
        className="min-w-0 flex-1 outline-none max-lg:pb-[calc(60px+env(safe-area-inset-bottom))] max-lg:group-has-data-exam/shell:pb-0 print:pb-0"
      >
        {children}
      </main>

      <TabBar isCurrent={isCurrent} paper={paperAt(pathname)} />
      <Finder controller={finder} papers={papers} />
    </div>
  );
}

function TabBar({ isCurrent, paper }: { isCurrent: (href: string) => boolean; paper?: Module }) {
  const [open, setOpen] = useState(false);
  const practising = [...PAPERS, MOCK].some(({ href }) => isCurrent(href));
  const tab =
    "flex h-[60px] w-full flex-col items-center justify-center gap-1 text-[12px] font-medium text-soft transition-[color,scale] -outline-offset-2 active:scale-95 aria-[current]:text-tone [&_svg]:size-[22px]";
  const link = ([{ href, label }, Icon]: [Item, TablerIcon]) => (
    <li key={href}>
      <Link href={href} aria-current={isCurrent(href) ? "page" : undefined} className={tab}>
        <Icon aria-hidden stroke={isCurrent(href) ? 2.25 : 1.75} />
        {label}
      </Link>
    </li>
  );

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-page pb-[env(safe-area-inset-bottom)] group-has-data-exam/shell:hidden lg:hidden print:hidden"
    >
      <ul className="grid grid-cols-5">
        {link(TABS[0])}
        <li>
          <Dialog open={open} onOpenChange={setOpen} presentation="sheet">
            <DialogTrigger aria-current={practising ? "true" : undefined} data-paper={paper} className={tab}>
              <IconPencil aria-hidden stroke={practising ? 2.25 : 1.75} />
              Papers
            </DialogTrigger>
            {/* The sheet moves itself: it follows the finger and can be thrown back down. */}
            <DialogContent
              // The library only closes it past two thirds of the way down. Past a third is asking already.
              onTouchEnd={({ currentTarget: sheet }) => {
                const pulled = sheet.offsetHeight - (window.innerHeight - sheet.getBoundingClientRect().top);
                if (pulled > sheet.offsetHeight * 0.36) setOpen(false);
              }}
              className="rounded-t-[20px] bg-page px-5 pt-2.5 pb-[calc(12px+env(safe-area-inset-bottom))] outline-none [--sheet-backdrop:rgb(0_0_0/0.28)]"
            >
              <span aria-hidden className="mx-auto mb-4 block h-1 w-9 rounded-full bg-tick" />
              <DialogTitle className="title text-[22px]">Which paper?</DialogTitle>
              <ul className="mt-2 divide-y">
                {[...PAPERS, MOCK].map(({ href, label, paper }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      aria-current={isCurrent(href) ? "page" : undefined}
                      className="flex h-14 items-center gap-4 text-[17px] active:text-soft aria-[current]:font-semibold"
                    >
                      {paper && <Booklet paper={paper} className="h-6 w-[19px] rounded-[4px]" />}
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
        </li>
        {TABS.slice(1).map(link)}
      </ul>
    </nav>
  );
}

/**
 * Every page and paper, a few letters away. It stands outside the header and the menu, since it would be hidden along with
 * the one it was in: open, unseen, and in the way of everything else.
 */
function Finder({ controller, papers }: { controller: DialogController; papers: NamedPaper[] }) {
  const [sit, goTo] = COMMANDS;
  const titles = papers.map(({ id, title, module }) => ({
    href: `/${module.toLowerCase()}?paper=${id}`,
    label: title,
    paper: module,
    keywords: [module, module === "Reading" ? "passage" : "recording"],
  }));
  const commands: typeof COMMANDS = [sit, { heading: "By title", items: titles }, goTo];
  const router = useRouter();
  return (
    <Dialog
      controller={controller}
      // There is nowhere to go from an open exam paper but out through its own Leave button.
      onOpenChange={(open, details) => open && document.querySelector("[data-exam]") && details.cancel()}
    >
      {/* Opened from the keyboard all day long, so it appears at once. */}
      <DialogBackdrop className="fixed inset-0 bg-[rgb(0_0_0/0.28)]" />
      <DialogContent className="fixed inset-0 mx-auto mt-[12dvh] mb-auto h-fit w-[calc(100%-32px)] max-w-[520px] overflow-hidden rounded-2xl bg-page shadow-[0_24px_60px_rgb(0_0_0/0.2)]">
        <DialogTitle className="sr-only">Find a page</DialogTitle>
        <Command
          // Every word typed has to be there, in any order: "writing 2" finds Writing Task 2.
          filter={({ label, keywords = [] }, typed) => {
            const words = [label, ...keywords].join(" ").toLowerCase();
            return typed
              .toLowerCase()
              .split(/\s+/)
              .every((word) => words.includes(word));
          }}
          onAction={(href) => {
            controller.close();
            leave(() => router.push(href));
          }}
        >
          <div className="flex items-center gap-3 border-b px-4">
            <IconSearch aria-hidden className="size-5 shrink-0 text-soft" />
            <CommandInput
              aria-label="Find a page"
              placeholder="Paper, title or page…"
              className="h-14 w-full bg-transparent text-[17px] outline-none"
            />
          </div>
          <CommandEmpty className="text-[15px] text-soft data-[empty]:px-5 data-[empty]:py-8">
            Nothing by that name. Try “essay” or “cue card”.
          </CommandEmpty>
          <CommandList className="max-h-[52dvh] overflow-y-auto overscroll-contain p-1.5">
            {commands.map(({ heading, items }) => (
              <CommandGroup key={heading} className="pb-1">
                <CommandGroupLabel className="label px-3 pt-3 pb-1.5">{heading}</CommandGroupLabel>
                {items.map(({ href, label, paper, keywords }) => (
                  <CommandItem
                    key={href}
                    value={href}
                    keywords={keywords}
                    className="group/item flex h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] data-highlighted:bg-wash"
                  >
                    {paper && <Booklet paper={paper} />}
                    <span className="truncate">{label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function CandidateMenu({ name, children }: { name: string; children: ReactNode }) {
  const router = useRouter();
  const signOut = async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) return void toast.error(error.message);
    forgetDrafts();
    toast.dismiss();
    router.push("/auth/login");
    router.refresh();
  };
  return (
    <Menu>
      {children}
      <MenuContent side="top" align="start" sideOffset={6} className={menuClass}>
        <p className="truncate px-3 pt-2 pb-1 text-[13px] text-soft lg:hidden">{name}</p>
        <MenuItem render={<Link href="/complete-profile" />} className={menuItemClass}>
          Exam details
        </MenuItem>
        <MenuItem render={<Link href="/privacy" />} className={menuItemClass}>
          Privacy
        </MenuItem>
        <MenuItem onSelect={signOut} className={menuItemClass}>
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
