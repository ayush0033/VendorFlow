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
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.AWS_BRANCH && process.env.AWS_APP_ID
      ? `https://${process.env.AWS_BRANCH}.${process.env.AWS_APP_ID}.amplifyapp.com`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const raw of candidates) {
    if (!raw || !raw.trim()) continue;
    const trimmed = raw.trim().replace(/\/$/, "");
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      // Validate URL so metadataBase / sitemap never throw during build
      return new URL(withProtocol).origin;
    } catch {
      continue;
    }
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
