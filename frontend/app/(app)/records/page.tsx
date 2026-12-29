import type { Metadata } from "next";
import { Page } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";
import { loadRecords } from "@/lib/records";
import { requireUser } from "@/lib/supabase-server";
import { formatDate, plural } from "@/lib/utils";
import { RecordsTable } from "./records-table";

export const metadata: Metadata = { title: "Results" };

export default async function RecordsPage() {
  const { supabase } = await requireUser();
  const records = await loadRecords(supabase);

  if (records.length === 0) {
    return (
      <Page
        title="No results yet."
        lead="Every essay, spoken answer and test you finish is listed here with its band."
        actions={
          <ButtonLink href="/writing" variant="accent">
            Start a practice
          </ButtonLink>
        }
      />
    );
  }
  return (
    <Page
      title={`${plural(records.length, "marked attempt")} since ${formatDate(records.at(-1)!.date)}.`}
      lead="Open any of them to see how it was marked."
    >
      <RecordsTable records={records} />
    </Page>
  );
}
