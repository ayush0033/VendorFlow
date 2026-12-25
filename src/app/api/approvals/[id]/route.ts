import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { mutateStore, makeId } from "@/lib/data/store";
import { approvalDecisionSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, canDecideApproval } from "@/lib/security/rbac";
import { computeDocumentStatus } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = approvalDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid decision payload" },
      { status: 400 }
    );
  }

  const outcome = mutateStore((store) => {
    const req = store.approvals.find((a) => a.id === id);
    if (!req || !assertOrganizationAccess(session.activeOrganizationId, req.organizationId)) {
      return { error: "Approval request not found", status: 404 as const };
    }

    const org = store.organizations.find((o) => o.id === session.activeOrganizationId);
    const now = new Date().toISOString();

    if (parsed.data.action !== "commented") {
      const check = canDecideApproval({
        role: session.role,
        actorUserId: session.userId,
        requestedByUserId: req.requestedBy,
        blockSelfApproval: org?.blockSelfApproval ?? true,
      });
      if (!check.allowed) {
        return { error: check.reason ?? "Forbidden", status: 403 as const };
      }

      req.status = parsed.data.action;

      // Sync linked supplier/document status smoothly
      const supplier = store.suppliers.find((s) => s.id === req.supplierId);
      if (supplier && (req.type === "new_supplier" || req.type === "supplier_reactivation")) {
        if (parsed.data.action === "approved") supplier.status = "approved";
        if (parsed.data.action === "rejected") supplier.status = "rejected";
        if (parsed.data.action === "changes_requested") supplier.status = "under_review";
        supplier.updatedAt = now;
      }

      if (req.documentId) {
        const doc = store.documents.find((d) => d.id === req.documentId);
        if (doc) {
          if (parsed.data.action === "approved") {
            doc.status = computeDocumentStatus("valid", doc.expirationDate);
          } else if (parsed.data.action === "rejected") {
            doc.status = "rejected";
          }
          doc.updatedAt = now;
        }
      }

      store.notifications.unshift({
        id: makeId("ntf"),
        organizationId: session.activeOrganizationId,
        userId: null,
        type:
          parsed.data.action === "approved"
            ? "supplier_approved"
            : parsed.data.action === "rejected"
              ? "supplier_rejected"
              : "supplier_approval_pending",
        title: `Approval ${parsed.data.action.replace("_", " ")}`,
        message: `${req.supplierName}: ${parsed.data.comment}`,
        link: "/app/approvals",
        isRead: false,
        createdAt: now,
      });
    }

    req.events.push({
      id: makeId("ev"),
      approvalId: req.id,
      actorId: session.userId,
      actorName: session.fullName,
      action: parsed.data.action,
      comment: parsed.data.comment,
      createdAt: now,
    });
    req.updatedAt = now;

    store.auditLogs.unshift({
      id: makeId("aud"),
      organizationId: session.activeOrganizationId,
      actorId: session.userId,
      actorEmail: session.email,
      scope: "organization",
      action: `approval.${parsed.data.action}`,
      targetType: "approval_request",
      targetId: req.id,
      metadata: { supplier: req.supplierName },
      createdAt: now,
    });

    return { approval: req, status: 200 as const };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  return NextResponse.json({ approval: outcome.approval });
}
