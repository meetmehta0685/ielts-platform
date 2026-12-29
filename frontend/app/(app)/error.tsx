"use client";

import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <Page
      title="This page didn't load."
      lead="Something went wrong on our side. Your saved work is safe."
      actions={
        <Button variant="secondary" onClick={unstable_retry}>
          Try again
        </Button>
      }
    />
  );
}
