export interface ServerEnvStatus {
  supabaseConfigured: boolean;
  supabaseServiceRoleConfigured: boolean;
  resendConfigured: boolean;
  googleAuthConfigured: boolean;
  masterAdminConfigured: boolean;
  masterAdminEmail: string | null;
  cronSecretConfigured: boolean;
  encryptionKeyConfigured: boolean;
  demoMode: boolean;
  appUrl: string;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project")
  );
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(
    isSupabaseConfigured() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("your-service-role")
  );
}

export function isResendConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY &&
      process.env.RESEND_FROM_EMAIL &&
      !process.env.RESEND_API_KEY.includes("re_your_")
  );
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" &&
      isSupabaseConfigured()
  );
}

export function getMasterAdminEmail(): string | null {
  const raw = process.env.MASTER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!raw || !raw.includes("@")) {
    return null;
  }
  return raw;
}

export function isDemoMode(): boolean {
  if (process.env.VENDORFLOW_DEMO_MODE === "false") return false;
  if (process.env.VENDORFLOW_DEMO_MODE === "true") return true;
  // Automatically enable local demo mode only when Supabase is not yet configured
  return !isSupabaseConfigured();
}

export function getAppUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3001";
}

export function getServerEnvStatus(): ServerEnvStatus {
  const masterAdminEmail = getMasterAdminEmail();
  return {
    supabaseConfigured: isSupabaseConfigured(),
    supabaseServiceRoleConfigured: isServiceRoleConfigured(),
    resendConfigured: isResendConfigured(),
    googleAuthConfigured: isGoogleAuthConfigured(),
    masterAdminConfigured: Boolean(masterAdminEmail),
    masterAdminEmail,
    cronSecretConfigured: Boolean(process.env.CRON_SECRET),
    encryptionKeyConfigured: Boolean(
      process.env.VENDORFLOW_ENCRYPTION_KEY &&
        process.env.VENDORFLOW_ENCRYPTION_KEY.trim().length >= 16 &&
        !process.env.VENDORFLOW_ENCRYPTION_KEY.includes("replace-with")
    ),
    demoMode: isDemoMode(),
    appUrl: getAppUrl(),
  };
}
