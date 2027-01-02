import { notFound } from "next/navigation";

/** Where the proxy sends signed-out visitors whose address leads nowhere. Signed in, they get the app's own page instead. */
export default function Nowhere() {
  notFound();
}
