import type { Metadata } from "next";
import { Suspense } from "react";
import { MockRow } from "@/components/mock-row";
import { Page, Section } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { findMocks } from "@/lib/mocks";
import { loadRecords } from "@/lib/records";
import { requireUser } from "@/lib/supabase-server";
import { formatDate, plural } from "@/lib/utils";
import { RecordsTable } from "./records-table";

export const metadata: Metadata = { title: "Results" };

const MOCKS_SHOWN = 3;

export default async function RecordsPage() {
  const { supabase } = await requireUser();
  const records = await loadRecords(supabase);

  if (records.length === 0) {
    return (
      <Page
        title="Nothing marked yet."
        lead="Every paper you hand in is kept here with its band and its marking. A reading test is a quick first one: five questions."
      >
        <ButtonLink href="/reading">Sit a reading test</ButtonLink>
      </Page>
    );
  }
  const mocks = findMocks(records);
  const rows = (some: typeof mocks) => (
    <ul className="divide-y">
      {some.map((mock) => (
        <li key={mock.href}>
          <MockRow mock={mock} title="Full mock" />
        </li>
      ))}
    </ul>
  );
  return (
    <Page
      title={`${plural(records.length, "paper")} marked`}
      lead={`Since ${formatDate(records.at(-1)!.date, { day: "numeric", month: "long", year: "numeric" })}. Open one to see its marking again.`}
    >
      {mocks.length > 0 && (
        <div className="mb-12">
          <Section title="Mock reports">
            {rows(mocks.slice(0, MOCKS_SHOWN))}
            {mocks.length > MOCKS_SHOWN && (
              <details className="border-t">
                <summary className="w-fit py-3 text-[15px] text-soft hover:text-ink">Earlier mocks</summary>
                {rows(mocks.slice(MOCKS_SHOWN))}
              </details>
            )}
          </Section>
        </div>
      )}
      <Suspense>
        <RecordsTable records={records} />
      </Suspense>
    </Page>
  );
}
