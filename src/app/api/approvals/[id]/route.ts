import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { mutateStore, makeId } from "@/lib/data/store";
import { approvalDecisionSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, canDecideApproval } from "@/lib/security/rbac";
import { computeDocumentStatus } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = approvalDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid decision payload" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [{ data: req }, { data: org }] = await Promise.all([
      supabase!.from("approval_requests").select("*").eq("id", id).eq("organization_id", session.activeOrganizationId).maybeSingle(),
      supabase!.from("organizations").select("block_self_approval").eq("id", session.activeOrganizationId).maybeSingle(),
    ]);

    if (!req) return NextResponse.json({ error: "Approval request not found" }, { status: 404 });

    if (parsed.data.action !== "commented") {
      const check = canDecideApproval({
        role: session.role,
        actorUserId: session.userId,
        requestedByUserId: req.requested_by ?? "",
        blockSelfApproval: Boolean(org?.block_self_approval ?? true),
      });
      if (!check.allowed) {
        return NextResponse.json({ error: check.reason ?? "Forbidden" }, { status: 403 });
      }

      await supabase!.from("approval_requests").update({ status: parsed.data.action }).eq("id", id);

      if (req.type === "new_supplier" || req.type === "supplier_reactivation") {
        const nextSupplierStatus =
          parsed.data.action === "approved"
            ? "approved"
            : parsed.data.action === "rejected"
              ? "rejected"
              : "under_review";
        await supabase!.from("suppliers").update({ status: nextSupplierStatus }).eq("id", req.supplier_id);
      }

      if (req.document_id) {
        const nextDocStatus = parsed.data.action === "approved" ? "valid" : parsed.data.action === "rejected" ? "rejected" : null;
        if (nextDocStatus) {
          await supabase!.from("supplier_documents").update({ status: nextDocStatus }).eq("id", req.document_id);
        }
      }
    }

    await supabase!.from("approval_events").insert({
      approval_id: req.id,
      actor_id: session.userId,
      actor_name: session.fullName,
      action: parsed.data.action,
      comment: parsed.data.comment,
    });

    return NextResponse.json({ ok: true, status: parsed.data.action });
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
      if (!check.allowed) return { error: check.reason ?? "Forbidden", status: 403 as const };

      req.status = parsed.data.action;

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
          if (parsed.data.action === "approved") doc.status = computeDocumentStatus("valid", doc.expirationDate);
          else if (parsed.data.action === "rejected") doc.status = "rejected";
          doc.updatedAt = now;
        }
      }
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
    return { approval: req, status: 200 as const };
  });

  if ("error" in outcome) return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  return NextResponse.json({ approval: outcome.approval });
}
