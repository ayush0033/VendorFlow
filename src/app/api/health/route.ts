import { NextResponse } from "next/server";
import { getServerEnvStatus } from "@/lib/env";
import { readStore } from "@/lib/data/store";

export async function GET() {
  const status = getServerEnvStatus();
  const store = readStore();

  return NextResponse.json({
    ok: true,
    service: "vendorflow",
    timestamp: new Date().toISOString(),
    databaseMode: status.supabaseConfigured ? "supabase" : status.demoMode ? "demo_local" : "unconfigured",
    supabaseConfigured: status.supabaseConfigured,
    resendConfigured: status.resendConfigured,
    googleAuthConfigured: status.googleAuthConfigured,
    masterAdminConfigured: status.masterAdminConfigured,
    cronSecretConfigured: status.cronSecretConfigured,
    encryptionKeyConfigured: status.encryptionKeyConfigured,
    maintenanceMode: store.settings.maintenanceMode,
  });
}
