import type { AppRole } from "../constants";

export type Permission =
  | "org:manage"
  | "team:manage"
  | "supplier:read"
  | "supplier:create"
  | "supplier:update"
  | "supplier:archive"
  | "onboarding:invite"
  | "document:read"
  | "document:upload"
  | "document:verify"
  | "approval:read"
  | "approval:create"
  | "approval:decide"
  | "category:manage"
  | "report:export"
  | "master_admin:access";

const ROLE_PERMISSIONS: Record<AppRole, Permission[]> = {
  master_admin: [
    // Intentionally scoped to platform administration — NOT unrestricted org document access
    "master_admin:access",
  ],
  org_owner: [
    "org:manage",
    "team:manage",
    "supplier:read",
    "supplier:create",
    "supplier:update",
    "supplier:archive",
    "onboarding:invite",
    "document:read",
    "document:upload",
    "document:verify",
    "approval:read",
    "approval:create",
    "approval:decide",
    "category:manage",
    "report:export",
  ],
  org_admin: [
    "org:manage",
    "team:manage",
    "supplier:read",
    "supplier:create",
    "supplier:update",
    "supplier:archive",
    "onboarding:invite",
    "document:read",
    "document:upload",
    "document:verify",
    "approval:read",
    "approval:create",
    "approval:decide",
    "category:manage",
    "report:export",
  ],
  procurement_manager: [
    "supplier:read",
    "supplier:create",
    "supplier:update",
    "onboarding:invite",
    "document:read",
    "document:upload",
    "document:verify",
    "approval:read",
    "approval:create",
    "approval:decide",
    "category:manage",
    "report:export",
  ],
  employee: [
    "supplier:read",
    "supplier:create",
    "document:read",
    "document:upload",
    "approval:read",
    "approval:create",
  ],
  supplier: [
    "document:upload",
  ],
};

export function hasPermission(role: AppRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function assertOrganizationAccess(
  userOrgId: string,
  resourceOrgId: string
): boolean {
  return Boolean(userOrgId && resourceOrgId && userOrgId === resourceOrgId);
}

/**
 * Verifies master administrator eligibility strictly against the protected
 * server-side MASTER_ADMIN_EMAIL env variable. Never grants access if unset.
 */
export function isAuthorizedMasterAdmin(
  userEmail: string | null | undefined,
  configuredMasterEmail: string | null | undefined
): boolean {
  if (!userEmail || !configuredMasterEmail) return false;
  const normalizedEnv = configuredMasterEmail.trim().toLowerCase();
  if (!normalizedEnv || !normalizedEnv.includes("@")) return false;
  return userEmail.trim().toLowerCase() === normalizedEnv;
}

/**
 * Prevents self-approval when an organization's policy requires independent review.
 */
export function canDecideApproval(params: {
  role: AppRole;
  actorUserId: string;
  requestedByUserId: string;
  blockSelfApproval: boolean;
}): { allowed: boolean; reason?: string } {
  if (!hasPermission(params.role, "approval:decide")) {
    return { allowed: false, reason: "Your role does not have permission to decide approvals." };
  }
  if (params.blockSelfApproval && params.actorUserId === params.requestedByUserId) {
    return {
      allowed: false,
      reason: "Organization policy prohibits approving or rejecting your own request.",
    };
  }
  return { allowed: true };
}
