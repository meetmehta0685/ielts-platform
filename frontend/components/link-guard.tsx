"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { leave } from "@/lib/leave";

/** Sends every plain press on a link to one of our pages through `leave`. */
export function LinkGuard() {
  const router = useRouter();
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin) return;
      if (link.hash && link.pathname === location.pathname) return;
      let free = false;
      leave(() => {
        if (event.eventPhase === Event.NONE) router.push(link.pathname + link.search + link.hash);
        else free = true;
      });
      // The link's own handlers still run, so a menu or sheet it is in closes as usual.
      if (!free) event.preventDefault();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);
  return null;
}
