import { Page } from "@/components/page";

export default function Loading() {
  return (
    <Page title={<span className="skeleton block h-[1em] w-[min(420px,80vw)]" />}>
      <div role="status" aria-label="Loading" className="flex flex-col gap-4">
        <div className="skeleton h-40" />
        <div className="skeleton h-64" />
      </div>
    </Page>
  );
}
