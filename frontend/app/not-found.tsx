import type { Metadata } from "next";
import { BrandLink } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1080px] flex-col px-5 sm:px-8">
      <header className="flex h-16 items-center">
        <BrandLink href="/" />
      </header>
      <main className="my-auto pb-24">
        <h1 className="title text-[40px] sm:text-[56px]">There’s nothing here.</h1>
        <p className="mt-4 text-[18px] text-soft">The link may be old, or mistyped.</p>
        <ButtonLink href="/" size="lg" className="mt-8">
          Back to the start
        </ButtonLink>
      </main>
    </div>
  );
}
