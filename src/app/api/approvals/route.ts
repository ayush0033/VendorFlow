import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { approvalCreateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const store = readStore();
  const approvals = store.approvals
    .filter((a) => a.organizationId === session.activeOrganizationId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return NextResponse.json({ approvals });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "approval:create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = approvalCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid approval request" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const created = mutateStore((store) => {
    const supplier = store.suppliers.find((s) => s.id === data.supplierId);
    if (!supplier || !assertOrganizationAccess(session.activeOrganizationId, supplier.organizationId)) {
      return null;
    }
    const doc = data.documentId
      ? store.documents.find(
          (d) => d.id === data.documentId && d.organizationId === session.activeOrganizationId
        )
      : null;

    const id = makeId("apr");
    const now = new Date().toISOString();
    const requestItem = {
      id,
      organizationId: session.activeOrganizationId,
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      documentId: doc?.id ?? null,
      documentName: doc?.name ?? null,
      type: data.type,
      title: data.title,
      description: data.description || "",
      status: "pending" as const,
      requestedBy: session.userId,
      requestedByName: session.fullName,
      assignedReviewerId: data.assignedReviewerId ?? null,
      assignedReviewerName: data.assignedReviewerName || "Procurement Review Team",
      events: [
        {
          id: makeId("ev"),
          approvalId: id,
          actorId: session.userId,
          actorName: session.fullName,
          action: "created" as const,
          comment: data.description || "Approval request submitted.",
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    store.approvals.unshift(requestItem);
    store.notifications.unshift({
      id: makeId("ntf"),
      organizationId: session.activeOrganizationId,
      userId: null,
      type: "approval_requested",
      title: "New Approval Request",
      message: `${session.fullName} requested approval: ${requestItem.title}`,
      link: "/app/approvals",
      isRead: false,
      createdAt: now,
    });
    return requestItem;
  });

  if (!created) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  return NextResponse.json({ approval: created }, { status: 201 });
}
