import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { BandCalculator } from "@/components/landing/band-calculator";
import { ModuleTiles } from "@/components/landing/module-tiles";
import { ModuleName, ProductMark } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { MODULE_COLOR, type Module } from "@/lib/bands";
import { getUser } from "@/lib/supabase-server";
import { cn } from "@/lib/utils";

const wrap = "mx-auto w-full max-w-[1180px] px-4 sm:px-6";
const section = cn(wrap, "scroll-mt-16 py-20 lg:py-28");
const heading = "font-display text-[36px] text-balance sm:text-[52px]";

const SITTING: { module: Module; minutes: number; time: string; body: string }[] = [
  { module: "Listening", minutes: 30, time: "30 min", body: "Questions to answer as you listen. Your raw score becomes a band." },
  { module: "Reading", minutes: 60, time: "60 min", body: "An academic passage, and a one-line reason for every answer you miss." },
  { module: "Writing", minutes: 60, time: "60 min", body: "Task 1 in 20 minutes, Task 2 in 40, each marked on the four criteria with the errors shown in your text. The full mock sets Task 2." },
  { module: "Speaking", minutes: 14, time: "11–14 min", body: "Three parts. In the full mock, a live AI examiner interviews you by voice." },
];

const FAQ: { question: string; answer: ReactNode }[] = [
  {
    question: "Is this an official IELTS score?",
    answer:
      "No, it is an estimate. AI marks writing and speaking against the public band descriptors, and reading and listening marks are scaled to the usual 40-question table. Only a test centre can issue a Test Report Form.",
  },
  {
    question: "Which modules can I practise?",
    answer:
      "All four: Listening and Reading tests, Writing Tasks 1 and 2, and Speaking Parts 1, 2 and 3. The practice tests are shorter than the real papers, with one passage or recording and five questions each. The full mock runs all four in one sitting, with Writing Task 2 only, and ends in one report.",
  },
  {
    question: "Is it free?",
    answer: "Yes. Create an account with your email or Google and every module is open. There is no paid plan.",
  },
  {
    question: "How is speaking marked?",
    answer:
      "Your answer is transcribed, then AI scores it on fluency and coherence, lexical resource, grammatical range and accuracy, and pronunciation. Pronunciation is judged from the transcript, so treat that band as a guide.",
  },
  {
    question: "Academic or General Training?",
    answer:
      "The reading and listening tests are Academic-style. Writing Task 1 offers both an Academic data task and a General Training letter, and Task 2 essays suit both.",
  },
  {
    question: "Who can see my results?",
    answer: "Only you. Every attempt is saved to your account, and your dashboard tracks your bands against your target.",
  },
];

export default async function LandingPage() {
  const signedIn = Boolean(await getUser());

  return (
    <div id="top">
      <header className="sticky top-0 z-40 border-b bg-sheet">
        <nav aria-label="Main" className={cn(wrap, "flex h-16 items-center justify-between gap-6")}>
          <Link href="/" className="flex items-center gap-2.5 text-[15px] font-semibold">
            <ProductMark />
            IELTS Prep
          </Link>
          <div className="hidden flex-1 gap-6 text-sm text-soft md:flex [&_a]:transition-colors [&_a:hover]:text-ink">
            <a href="#modules">Modules</a>
            <a href="#your-bands">Band calculator</a>
            <a href="#questions">Questions</a>
          </div>
          {signedIn ? (
            <ButtonLink href="/dashboard" variant="accent" size="sm">
              Dashboard
            </ButtonLink>
          ) : (
            <div className="flex gap-1.5">
              <ButtonLink href="/auth/login" variant="ghost" size="sm">
                Sign in
              </ButtonLink>
              <ButtonLink href="/auth/signup" variant="accent" size="sm">
                Start free
              </ButtonLink>
            </div>
          )}
        </nav>
      </header>

      <main>
        <section className={cn(wrap, "pt-14 pb-20 sm:pt-20 lg:pb-28")}>
          <h1 className="max-w-[13ch] font-display text-[44px] text-balance sm:text-[64px] lg:text-[84px]">
            Know your band before exam day.
          </h1>
          <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
            <p className="max-w-[44ch] text-[17px] text-pretty text-soft sm:text-[19px]">
              Timed practice for Listening, Reading, Writing and Speaking, with every answer marked against the official
              band descriptors.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href={signedIn ? "/dashboard" : "/auth/signup"} variant="accent" size="lg">
                {signedIn ? "Go to your dashboard" : "Start practising free"}
              </ButtonLink>
              <a href="#your-bands" className="link text-[15px]">
                Work out an overall band
              </a>
            </div>
          </div>
          <ModuleTiles />
        </section>

        <section className={section} aria-labelledby="sitting-title">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 id="sitting-title" className={cn(heading, "max-w-[16ch]")}>
              A full sitting, in exam order.
            </h2>
            <p className="max-w-[36ch] text-[17px] text-soft">
              Take one module when you have time, or rehearse the whole day in the full mock.
            </p>
          </div>
          <div aria-hidden className="mt-12 flex h-3 gap-1.5">
            {SITTING.map(({ module, minutes }) => (
              <span key={module} className={cn("rounded-full", MODULE_COLOR[module])} style={{ flex: minutes }} />
            ))}
          </div>
          <ol className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {SITTING.map(({ module, time, body }) => (
              <li key={module} className="border-t pt-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-[17px] font-semibold">
                    <ModuleName module={module} />
                  </h3>
                  <span className="text-[15px] text-soft">{time}</span>
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-soft">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="your-bands" className={section} aria-labelledby="bands-title">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-5">
              <h2 id="bands-title" className={cn(heading, "max-w-[14ch]")}>
                Work out an overall band.
              </h2>
              <p className="mt-4 max-w-[36ch] text-[17px] text-soft">
                Your overall band is the average of the four modules, rounded to the nearest half. An average ending in
                .25 or .75 rounds up.
              </p>
            </div>
            <BandCalculator />
          </div>
        </section>

        <section id="questions" className={section} aria-labelledby="faq-title">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
            <h2 id="faq-title" className={cn(heading, "max-w-[12ch] lg:col-span-5")}>
              Questions before you start.
            </h2>
            <div className="divide-y border-y lg:col-span-7">
              {FAQ.map(({ question, answer }, i) => (
                <details key={question} open={i === 0} className="group">
                  <summary className="flex min-h-16 list-none items-center justify-between gap-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-soft transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="max-w-[60ch] pb-6 text-[15px] leading-relaxed text-soft">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={wrap} aria-labelledby="cta-title">
          <div className="flex flex-col gap-8 rounded-2xl bg-brand px-6 py-12 text-white sm:px-10 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 id="cta-title" className="max-w-[14ch] font-display text-[40px] text-balance sm:text-[60px]">
                Sit your first test today.
              </h2>
              <p className="mt-5 max-w-[40ch] text-[17px] text-white/90">
                Practise one module or sit the full mock. Every result is saved to your account.
              </p>
            </div>
            <ButtonLink
              href={signedIn ? "/simulator" : "/auth/signup"}
              size="lg"
              className="self-start bg-white text-ink focus-visible:outline-white hover:bg-white/90 lg:self-auto"
            >
              {signedIn ? "Sit the full mock" : "Create a free account"}
            </ButtonLink>
          </div>
        </section>
      </main>

      <footer
        className={cn(
          wrap,
          "flex flex-col gap-6 py-10 text-sm text-soft md:flex-row md:items-center md:justify-between"
        )}
      >
        <p className="max-w-[72ch]">
          IELTS Prep is an independent practice tool, not affiliated with IELTS, the British Council, IDP or Cambridge
          University Press &amp; Assessment. Bands shown here are estimates.
        </p>
        <nav aria-label="Footer" className="flex shrink-0 gap-4 [&_a:hover]:text-ink">
          <Link href="/privacy">Privacy</Link>
          <a href="#top">Back to top</a>
        </nav>
      </footer>
    </div>
  );
}
