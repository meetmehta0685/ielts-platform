import { Page } from "@/components/page";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Page
      title="We can’t find that."
      lead="This result or conversation isn’t in your account. The link may be old, or belong to someone else."
    >
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/records">All results</ButtonLink>
        <ButtonLink href="/dashboard" variant="secondary">
          Today
        </ButtonLink>
      </div>
    </Page>
  );
}
