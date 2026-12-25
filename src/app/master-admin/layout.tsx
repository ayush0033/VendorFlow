import React from "react";
import { redirect } from "next/navigation";
import { getServerSessionContext } from "@/lib/auth/session";
import { MasterAdminShell } from "@/components/master-admin/MasterAdminShell";

export default async function MasterAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSessionContext();

  // Strict server-side authorization guard — never rely on frontend hiding alone
  if (!session || !session.isMasterAdmin) {
    redirect("/app?error=master_admin_forbidden");
  }

  return (
    <MasterAdminShell adminEmail={session.email} isDemo={session.isDemo}>
      {children}
    </MasterAdminShell>
  );
}
