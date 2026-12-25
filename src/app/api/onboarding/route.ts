import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { invitationCreateSchema } from "@/lib/validation/schemas";
import { hasPermission } from "@/lib/security/rbac";
import { generateSecureToken } from "@/lib/security/tokens";
import { buildSupplierInvitationEmail, sendTransactionalEmail } from "@/lib/email/resend";
import { DOCUMENT_CATEGORY_LABELS } from "@/lib/constants";
import { getAppUrl } from "@/lib/env";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const store = readStore();
  const invitations = store.invitations
    .filter((i) => i.organizationId === session.activeOrganizationId)
    .map(({ tokenHash: _hash, ...safe }) => safe)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json({ invitations });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "onboarding:invite")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = invitationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid invitation" },
      { status: 400 }
    );
  }

  const { raw, hash } = generateSecureToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000);
  const portalUrl = `${getAppUrl()}/portal/${raw}`;

  const created = mutateStore((store) => {
    const org = store.organizations.find((o) => o.id === session.activeOrganizationId);
    const inv = {
      id: makeId("inv"),
      organizationId: session.activeOrganizationId,
      supplierId: null,
      email: parsed.data.email,
      companyName: parsed.data.companyName,
      tokenHash: hash,
      previewToken: session.isDemo ? raw : undefined,
      requiredDocuments: parsed.data.requiredDocuments,
      status: "pending" as const,
      draftPayload: null,
      expiresAt: expiresAt.toISOString(),
      sentAt: now.toISOString(),
      submittedAt: null,
      createdBy: session.userId,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    store.invitations.unshift(inv);
    store.auditLogs.unshift({
      id: makeId("aud"),
      organizationId: session.activeOrganizationId,
      actorId: session.userId,
      actorEmail: session.email,
      scope: "organization",
      action: "invitation.created",
      targetType: "supplier_invitation",
      targetId: inv.id,
      metadata: { companyName: inv.companyName, email: inv.email },
      createdAt: now.toISOString(),
    });
    return { inv, orgName: org?.name ?? "VendorFlow Workspace" };
  });

  const emailResult = await sendTransactionalEmail({
    to: created.inv.email,
    subject: `Supplier Onboarding Invitation from ${created.orgName}`,
    html: buildSupplierInvitationEmail({
      organizationName: created.orgName,
      companyName: created.inv.companyName,
      portalUrl,
      requiredDocuments: created.inv.requiredDocuments.map((d) => DOCUMENT_CATEGORY_LABELS[d]),
    }),
  });

  const { tokenHash: _hash, ...safeInvite } = created.inv;
  return NextResponse.json(
    {
      invitation: safeInvite,
      portalUrl,
      emailDelivery: emailResult,
    },
    { status: 201 }
  );
}
