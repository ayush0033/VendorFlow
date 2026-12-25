import { NextResponse } from "next/server";
import { getServerEnvStatus } from "@/lib/env";
import { readStore } from "@/lib/data/store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const status = getServerEnvStatus();
  let databaseConnected = false;
  let maintenanceMode = false;

  if (status.supabaseConfigured) {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data, error } = await admin
        .from("application_settings")
        .select("maintenance_mode")
        .eq("id", 1)
        .maybeSingle();
      databaseConnected = !error;
      maintenanceMode = Boolean(data?.maintenance_mode);
    }
  } else {
    maintenanceMode = readStore().settings.maintenanceMode;
  }

  return NextResponse.json({
    ok: true,
    service: "vendorflow",
    timestamp: new Date().toISOString(),
    databaseMode: status.supabaseConfigured ? "supabase" : status.demoMode ? "demo_local" : "unconfigured",
    databaseConnected,
    supabaseConfigured: status.supabaseConfigured,
    resendConfigured: status.resendConfigured,
    googleAuthConfigured: status.googleAuthConfigured,
    masterAdminConfigured: status.masterAdminConfigured,
    cronSecretConfigured: status.cronSecretConfigured,
    encryptionKeyConfigured: status.encryptionKeyConfigured,
    maintenanceMode,
  });
}
