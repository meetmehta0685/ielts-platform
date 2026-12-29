import { AppShell } from "@/components/app-shell";
import { displayName, requireUser } from "@/lib/supabase-server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  return <AppShell name={displayName(user)}>{children}</AppShell>;
}
