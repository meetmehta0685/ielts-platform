import { toast } from "@/components/ui/toasts";
import { OFFLINE } from "./client";

type Ask = (go: () => void) => void;
/** The newest asks first: a page still sliding away can overlap the one under it. */
const asks: Ask[] = [];

/** Has `leave` put the question to the page first. Returns how to stop. */
export function guardLeaving(next: Ask) {
  asks.push(next);
  return () => void asks.splice(asks.indexOf(next), 1);
}

/** Goes to another page, unless the connection is down: the browser would swap the whole app for its own error page. */
export function whenOnline(go: () => void) {
  if (navigator.onLine) go();
  else toast.error(OFFLINE);
}

/** Goes to another page, asking first when there is work here that would be lost. */
export const leave = (go: () => void) =>
  whenOnline(() => {
    const ask = asks.at(-1);
    if (ask) ask(go);
    else go();
  });
