"use client";

import { useTransition, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage, post } from "@/lib/client";

export function BuildPlanButton({ confirm, children, ...props }: { confirm?: string } & ComponentProps<typeof Button>) {
  const router = useRouter();
  const [building, startBuilding] = useTransition();

  const build = () => {
    if (confirm && !window.confirm(confirm)) return;
    startBuilding(async () => {
      try {
        await post("/api/plan");
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error));
      }
    });
  };

  return (
    <Button {...props} onClick={build} disabled={building}>
      {building ? "Building, about 20 seconds…" : children}
    </Button>
  );
}
