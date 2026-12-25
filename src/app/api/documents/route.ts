import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { documentCreateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { computeDocumentStatus } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DocumentStatus } from "@/lib/constants";

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? "all";
  const category = searchParams.get("category") ?? "all";
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: rows } = await supabase!
      .from("supplier_documents")
      .select("*, suppliers(company_name)")
      .eq("organization_id", session.activeOrganizationId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });

    const documents = (rows ?? [])
      .map((d) => {
        const supJoin = d.suppliers as { company_name?: string } | null;
        return {
          id: d.id,
          organizationId: d.organization_id,
          supplierId: d.supplier_id,
          supplierName: supJoin?.company_name ?? "Supplier",
          name: d.name,
          category: d.category,
          fileName: d.file_name,
          storagePath: d.storage_path,
          mimeType: d.mime_type,
          fileSize: Number(d.file_size ?? 0),
          version: d.version,
          status: computeDocumentStatus(d.status as DocumentStatus, d.expiration_date),
          uploadedBy: d.uploaded_by ?? "Team",
          expirationDate: d.expiration_date,
          lastReminderDaysSent: d.last_reminder_days_sent ?? [],
          notes: d.notes,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        };
      })
      .filter((d) => (status !== "all" ? d.status === status : true))
      .filter((d) => (category !== "all" ? d.category === category : true))
      .filter((d) =>
        search ? `${d.name} ${d.supplierName} ${d.fileName}`.toLowerCase().includes(search) : true
      );

    return NextResponse.json({ documents });
  }

  const store = readStore();
  let documents = store.documents
    .filter((d) => d.organizationId === session.activeOrganizationId)
    .map((d) => ({ ...d, status: computeDocumentStatus(d.status, d.expirationDate) }));

  if (status !== "all") documents = documents.filter((d) => d.status === status);
  if (category !== "all") documents = documents.filter((d) => d.category === category);
  if (search) {
    documents = documents.filter((d) =>
      `${d.name} ${d.supplierName} ${d.fileName}`.toLowerCase().includes(search)
    );
  }
  documents.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return NextResponse.json({ documents });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "document:upload")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = documentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid document metadata" }, { status: 400 });
  }

  const data = parsed.data;
  const safeFileName = data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const computedStatus = computeDocumentStatus(data.status, data.expirationDate || null);

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: sup } = await supabase!
      .from("suppliers")
      .select("id, company_name")
      .eq("id", data.supplierId)
      .eq("organization_id", session.activeOrganizationId)
      .maybeSingle();

    if (!sup) return NextResponse.json({ error: "Supplier not found in active organization" }, { status: 404 });

    const { data: doc, error } = await supabase!
      .from("supplier_documents")
      .insert({
        organization_id: session.activeOrganizationId,
        supplier_id: sup.id,
        name: data.name,
        category: data.category,
        file_name: safeFileName,
        storage_path: `${session.activeOrganizationId}/${sup.id}/${Date.now()}-${safeFileName}`,
        mime_type: data.mimeType,
        file_size: data.fileSize,
        status: computedStatus,
        uploaded_by: session.userId,
        expiration_date: data.expirationDate || null,
        notes: data.notes || null,
      })
      .select("*")
      .single();

    if (error || !doc) return NextResponse.json({ error: error?.message ?? "Upload failed" }, { status: 400 });

    return NextResponse.json(
      {
        document: {
          id: doc.id,
          organizationId: doc.organization_id,
          supplierId: doc.supplier_id,
          supplierName: sup.company_name,
          name: doc.name,
          category: doc.category,
          fileName: doc.file_name,
          storagePath: doc.storage_path,
          status: doc.status,
          createdAt: doc.created_at,
        },
      },
      { status: 201 }
    );
  }

  const created = mutateStore((store) => {
    const supplier = store.suppliers.find((s) => s.id === data.supplierId);
    if (!supplier || !assertOrganizationAccess(session.activeOrganizationId, supplier.organizationId)) return null;

    const now = new Date().toISOString();
    const doc = {
      id: makeId("doc"),
      organizationId: session.activeOrganizationId,
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      name: data.name,
      category: data.category,
      fileName: safeFileName,
      storagePath: `${session.activeOrganizationId}/${supplier.id}/${Date.now()}-${safeFileName}`,
      mimeType: data.mimeType,
      fileSize: data.fileSize,
      version: 1,
      status: computedStatus,
      uploadedBy: session.fullName,
      expirationDate: data.expirationDate || null,
      lastReminderDaysSent: [],
      notes: data.notes || null,
      createdAt: now,
      updatedAt: now,
    };

    store.documents.unshift(doc);
    store.notifications.unshift({
      id: makeId("ntf"),
      organizationId: session.activeOrganizationId,
      userId: null,
      type: "new_document_uploaded",
      title: "New Document Uploaded",
      message: `${doc.name} was uploaded for ${supplier.companyName}.`,
      link: "/app/documents",
      isRead: false,
      createdAt: now,
    });
    return doc;
  });

  if (!created) return NextResponse.json({ error: "Supplier not found in active organization" }, { status: 404 });
  return NextResponse.json({ document: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "document:verify")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? body.status : "";
  if (!id || !["valid", "rejected", "pending_review"].includes(status)) {
    return NextResponse.json({ error: "Invalid document update" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase!
      .from("supplier_documents")
      .select("id, expiration_date")
      .eq("id", id)
      .eq("organization_id", session.activeOrganizationId)
      .maybeSingle();
    if (!existing) return NextResponse.json({ error: "Document not found" }, { status: 404 });

    const nextStatus = computeDocumentStatus(
      status as "valid" | "rejected" | "pending_review",
      existing.expiration_date
    );
    const { error } = await supabase!
      .from("supplier_documents")
      .update({ status: nextStatus })
      .eq("id", id)
      .eq("organization_id", session.activeOrganizationId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, status: nextStatus });
  }

  const updated = mutateStore((store) => {
    const doc = store.documents.find((d) => d.id === id);
    if (!doc || !assertOrganizationAccess(session.activeOrganizationId, doc.organizationId)) return null;
    doc.status = computeDocumentStatus(status as "valid" | "rejected" | "pending_review", doc.expirationDate);
    doc.updatedAt = new Date().toISOString();
    return doc;
  });

  if (!updated) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  return NextResponse.json({ document: updated });
}
