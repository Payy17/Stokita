import { redirect } from "next/navigation";
import { getStaffSession } from "@/auth";
import { GudangShell } from "@/components/GudangShell";

export const dynamic = "force-dynamic";

export default async function GudangLayout({ children }: { children: React.ReactNode }) {
  const session = await getStaffSession();
  if (!session) redirect("/login");

  return (
    <GudangShell userEmail={session.user.email} userName={session.user.name}>
      {children}
    </GudangShell>
  );
}
