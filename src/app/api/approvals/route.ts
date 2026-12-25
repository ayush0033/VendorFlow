import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { approvalCreateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: rows } = await supabase!
      .from("approval_requests")
      .select("*, suppliers(company_name), supplier_documents(name), approval_events(*)")
      .eq("organization_id", session.activeOrganizationId)
      .order("updated_at", { ascending: false });

    const approvals = (rows ?? []).map((r) => ({
      id: r.id,
      organizationId: r.organization_id,
      supplierId: r.supplier_id,
      supplierName: (r.suppliers as { company_name?: string } | null)?.company_name ?? "Supplier",
      documentId: r.document_id,
      documentName: (r.supplier_documents as { name?: string } | null)?.name ?? null,
      type: r.type,
      title: r.title,
      description: r.description,
      status: r.status,
      requestedBy: r.requested_by ?? "",
      requestedByName: "Team Member",
      assignedReviewerId: r.assigned_reviewer_id,
      assignedReviewerName: "Procurement Reviewer",
      events: ((r.approval_events as Array<Record<string, unknown>>) ?? []).map((ev) => ({
        id: String(ev.id),
        approvalId: String(ev.approval_id),
        actorId: String(ev.actor_id ?? ""),
        actorName: String(ev.actor_name ?? "Reviewer"),
        action: String(ev.action),
        comment: String(ev.comment),
        createdAt: String(ev.created_at),
      })),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    return NextResponse.json({ approvals });
  }

  const store = readStore();
  const approvals = store.approvals
    .filter((a) => a.organizationId === session.activeOrganizationId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return NextResponse.json({ approvals });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "approval:create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = approvalCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid approval request" }, { status: 400 });
  }

  const data = parsed.data;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: row, error } = await supabase!
      .from("approval_requests")
      .insert({
        organization_id: session.activeOrganizationId,
        supplier_id: data.supplierId,
        document_id: data.documentId || null,
        type: data.type,
        title: data.title,
        description: data.description || "",
        status: "pending",
        requested_by: session.userId,
        assigned_reviewer_id: data.assignedReviewerId || null,
      })
      .select("*")
      .single();

    if (error || !row) return NextResponse.json({ error: error?.message ?? "Create failed" }, { status: 400 });

    await supabase!.from("approval_events").insert({
      approval_id: row.id,
      actor_id: session.userId,
      actor_name: session.fullName,
      action: "created",
      comment: data.description || "Approval request submitted.",
    });

    return NextResponse.json({ approval: { id: row.id, status: row.status, title: row.title } }, { status: 201 });
  }

  const created = mutateStore((store) => {
    const supplier = store.suppliers.find((s) => s.id === data.supplierId);
    if (!supplier || !assertOrganizationAccess(session.activeOrganizationId, supplier.organizationId)) return null;
    const doc = data.documentId
      ? store.documents.find((d) => d.id === data.documentId && d.organizationId === session.activeOrganizationId)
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
    return requestItem;
  });

  if (!created) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  return NextResponse.json({ approval: created }, { status: 201 });
}
