import { createSupabaseAdminClient } from "./admin";
import { getMasterAdminEmail } from "../env";
import { isAuthorizedMasterAdmin } from "../security/rbac";
import { slugify } from "../utils";

/**
 * Ensures an authenticated Supabase user has:
 * 1) A `user_profiles` record (master admin flag synced strictly from MASTER_ADMIN_EMAIL)
 * 2) At least one `organizations` workspace + `org_owner` membership
 * 3) Default supplier categories for a clean first-run experience
 */
export async function ensureSupabaseUserBootstrapped(params: {
  userId: string;
  email: string;
  fullName: string;
  organizationName?: string;
  emailVerified?: boolean;
}): Promise<{ organizationId: string | null; isMasterAdmin: boolean }> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { organizationId: null, isMasterAdmin: false };
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  const isMasterAdmin =
    Boolean(params.emailVerified) &&
    isAuthorizedMasterAdmin(normalizedEmail, getMasterAdminEmail());

  // Upsert profile while strictly controlling is_master_admin from server env var
  await admin.from("user_profiles").upsert(
    {
      id: params.userId,
      email: normalizedEmail,
      full_name: params.fullName || normalizedEmail.split("@")[0] || "User",
      is_master_admin: isMasterAdmin,
      email_verified: Boolean(params.emailVerified),
      last_active_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  // Check for existing active membership
  const { data: existing } = await admin
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", params.userId)
    .eq("status", "active")
    .limit(1);

  if (existing && existing.length > 0) {
    return { organizationId: existing[0].organization_id, isMasterAdmin };
  }

  // Create initial isolated organization for the new user
  const orgName =
    params.organizationName?.trim() || `${params.fullName.split(" ")[0] || "My"} Workspace`;
  const slug = `${slugify(orgName) || "workspace"}-${params.userId.slice(0, 6)}`;

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({
      name: orgName,
      slug,
      industry: "General",
      country: "United States",
    })
    .select("id")
    .single();

  if (orgError || !org) {
    return { organizationId: null, isMasterAdmin };
  }

  await admin.from("organization_members").insert({
    organization_id: org.id,
    user_id: params.userId,
    email: normalizedEmail,
    full_name: params.fullName || normalizedEmail.split("@")[0] || "Owner",
    role: "org_owner",
    status: "active",
  });

  await admin.from("supplier_categories").insert([
    { organization_id: org.id, name: "Raw Materials", description: "Core materials and physical inputs.", color: "#14213D" },
    { organization_id: org.id, name: "Logistics & Freight", description: "Carriers, shipping, and warehousing.", color: "#16B8A6" },
    { organization_id: org.id, name: "IT & Cloud Services", description: "Software, security, and technical vendors.", color: "#625BFF" },
    { organization_id: org.id, name: "Professional Services", description: "Legal, accounting, and consulting partners.", color: "#F59E0B" },
  ]);

  return { organizationId: org.id, isMasterAdmin };
}
