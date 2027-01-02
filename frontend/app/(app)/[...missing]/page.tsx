import type { Metadata } from "next";
import { Band, Ruler, RulerNumbers } from "@/components/band";
import { Page } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** Any address nothing else answers to. A page of its own, so it comes with the app around it. */
export default function MissingPage() {
  return (
    <Page
      title="There’s no page here."
      lead="In IELTS, band 0 is for someone who didn’t turn up. This page didn’t either: the link may be old, or mistyped."
    >
      <div className="mb-12 grid items-end gap-x-12 gap-y-6 sm:grid-cols-[auto_minmax(0,1fr)]">
        <Band band={0} className="text-[112px] sm:text-[136px]" />
        <div className="pb-2 sm:pb-4">
          <Ruler band={0} from={0} className="h-12" />
          <div className="mt-2">
            <RulerNumbers from={0} />
          </div>
        </div>
      </div>
      <ButtonLink href="/dashboard" size="lg">
        Back to Today
      </ButtonLink>
    </Page>
  );
}
