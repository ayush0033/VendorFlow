import { createClient } from "@supabase/supabase-js";
import { isServiceRoleConfigured } from "../env";

/**
 * Privileged service-role client. ONLY import in trusted server-side route handlers
 * or bootstrap scripts — NEVER expose to client components or bundles.
 */
export function createSupabaseAdminClient() {
  if (!isServiceRoleConfigured()) {
    return null;
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
