import { useEffect, useEffectEvent } from "react";
import { guardLeaving } from "@/lib/leave";

/**
 * Asks before work is thrown away, for as long as it is `active`. Back and links call `onLeave`, which gets where
 * a link was going; closing the tab asks in the browser's own words.
 */
export function useLeaveGuard(onLeave: (go?: () => void) => void, active = true) {
  const leave = useEffectEvent(onLeave);
  useEffect(() => {
    if (!active) return;
    // A spare history entry for Back to use up. It is marked, so papers in a row share one.
    const guard = () => {
      if (!window.history.state?.exam) window.history.pushState({ ...window.history.state, exam: true }, "");
    };
    const onPop = () => {
      guard();
      leave();
    };
    const onClose = (event: BeforeUnloadEvent) => event.preventDefault();
    guard();
    const release = guardLeaving((go) => leave(go));
    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onClose);
    return () => {
      release();
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onClose);
    };
  }, [active]);
}
