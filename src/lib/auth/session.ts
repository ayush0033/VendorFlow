import { cookies } from "next/headers";
import { getMasterAdminEmail, isDemoMode, isSupabaseConfigured } from "../env";
import { createSupabaseServerClient } from "../supabase/server";
import { isAuthorizedMasterAdmin } from "../security/rbac";
import { readStore } from "../data/store";
import type { AppRole } from "../constants";
import type { SessionContext } from "../types/domain";

export const ACTIVE_ORG_COOKIE = "vf_active_org";

/**
 * Resolves the current authenticated session context strictly on the server.
 *
 * Security invariants:
 * - Master Administrator privileges require a LIVE Supabase Auth session whose
 *   email is BOTH verified (`email_confirmed_at` present) AND strictly matches
 *   the protected server-side `MASTER_ADMIN_EMAIL` environment variable.
 * - Demo Mode NEVER grants Master Administrator access and NEVER impersonates
 *   any real administrator email address.
 */
export async function getServerSessionContext(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const requestedOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !user.email) return null;

    const masterEmail = getMasterAdminEmail();
    const emailVerified = Boolean(user.email_confirmed_at);
    const isMasterAdmin =
      emailVerified && isAuthorizedMasterAdmin(user.email, masterEmail);

    const { data: memberships } = await supabase
      .from("organization_members")
      .select("organization_id, role, status")
      .eq("user_id", user.id)
      .eq("status", "active");

    const activeMembership =
      memberships?.find((m) => m.organization_id === requestedOrgId) ?? memberships?.[0];

    return {
      userId: user.id,
      email: user.email,
      fullName:
        (user.user_metadata?.full_name as string | undefined) ??
        user.email.split("@")[0] ??
        "User",
      isMasterAdmin,
      activeOrganizationId: activeMembership?.organization_id ?? "",
      role:
        (activeMembership?.role as AppRole | undefined) ??
        (isMasterAdmin ? "master_admin" : "employee"),
      isDemo: false,
    };
  }

  if (!isDemoMode()) {
    return null;
  }

  // Safe, fictional non-privileged Demo Mode session — NEVER grants master_admin
  const store = readStore();
  const demoUser =
    store.users.find((u) => u.id === "usr-demo-visitor") ??
    store.users.find((u) => !u.isMasterAdmin) ??
    store.users[0];
  if (!demoUser) return null;

  const memberships = store.members.filter(
    (m) => m.userId === demoUser.id && m.status === "active"
  );
  const activeMembership =
    memberships.find((m) => m.organizationId === requestedOrgId) ?? memberships[0];

  return {
    userId: demoUser.id,
    email: demoUser.email,
    fullName: demoUser.fullName,
    isMasterAdmin: false, // ALWAYS false in Demo Mode
    activeOrganizationId:
      activeMembership?.organizationId ?? store.organizations[0]?.id ?? "",
    role: activeMembership?.role ?? "org_admin",
    isDemo: true,
  };
}
