import { useEffect, useEffectEvent, useState } from "react";

/**
 * Counts down while `running`, then calls `onExpire` once. It measures against the clock, so a
 * throttled background tab does not gain time. Returns the seconds left and a way to set them.
 */
export function useCountdown(seconds: number, running: boolean, onExpire: () => void) {
  const [left, setLeft] = useState(seconds);
  const readLeft = useEffectEvent(() => left);
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (!running || readLeft() === 0) return;
    const deadline = Date.now() + readLeft() * 1000;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) {
        clearInterval(timer);
        expire();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [running]);

  return [left, setLeft] as const;
}
