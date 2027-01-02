"use client";

import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <Page title="This page didn’t load." lead="That’s on us, and your saved work is safe. Trying again usually fixes it.">
      <Button onClick={unstable_retry}>Try again</Button>
    </Page>
  );
}
