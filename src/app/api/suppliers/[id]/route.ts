import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { supplierUpdateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { decryptSensitiveField, encryptSensitiveField } from "@/lib/security/encryption";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeDecrypt(val: string | null | undefined): string | null {
  try {
    return decryptSensitiveField(val);
  } catch {
    return null;
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: s } = await supabase!
      .from("suppliers")
      .select("*, supplier_categories(name)")
      .eq("id", id)
      .eq("organization_id", session.activeOrganizationId)
      .maybeSingle();

    if (!s) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });

    const [{ data: docs }, { data: aprs }, { data: logs }] = await Promise.all([
      supabase!.from("supplier_documents").select("*").eq("supplier_id", id).eq("organization_id", session.activeOrganizationId),
      supabase!.from("approval_requests").select("*").eq("supplier_id", id).eq("organization_id", session.activeOrganizationId),
      supabase!.from("audit_logs").select("*").eq("target_id", id).eq("organization_id", session.activeOrganizationId),
    ]);

    const catJoin = s.supplier_categories as { name?: string } | null;
    return NextResponse.json({
      supplier: {
        id: s.id,
        organizationId: s.organization_id,
        name: s.name,
        companyName: s.company_name,
        legalBusinessName: s.legal_business_name,
        registrationNumber: safeDecrypt(s.registration_number),
        taxReference: safeDecrypt(s.tax_reference),
        email: s.email,
        phone: s.phone,
        website: s.website,
        country: s.country,
        address: s.address,
        categoryId: s.category_id,
        categoryName: catJoin?.name ?? "General",
        status: s.status,
        description: s.description,
        contacts: s.contacts ?? [],
        notes: s.notes ?? [],
        isArchived: s.is_archived,
        createdAt: s.created_at,
        updatedAt: s.updated_at,
      },
      documents: (docs ?? []).map((d) => ({
        id: d.id, organizationId: d.organization_id, supplierId: d.supplier_id, supplierName: s.company_name,
        name: d.name, category: d.category, fileName: d.file_name, storagePath: d.storage_path,
        mimeType: d.mime_type, fileSize: d.file_size, version: d.version, status: d.status,
        uploadedBy: d.uploaded_by ?? "Team", expirationDate: d.expiration_date,
        lastReminderDaysSent: d.last_reminder_days_sent ?? [], notes: d.notes,
        createdAt: d.created_at, updatedAt: d.updated_at,
      })),
      approvals: (aprs ?? []).map((a) => ({
        id: a.id, title: a.title, status: a.status, type: a.type,
        requestedByName: a.requested_by ?? "Team", createdAt: a.created_at,
      })),
      activity: (logs ?? []).map((l) => ({
        id: l.id, action: l.action, actorEmail: l.actor_email, createdAt: l.created_at,
      })),
    });
  }

  const store = readStore();
  const supplier = store.suppliers.find((s) => s.id === id);
  if (!supplier || !assertOrganizationAccess(session.activeOrganizationId, supplier.organizationId)) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  const documents = store.documents.filter(
    (d) => d.organizationId === session.activeOrganizationId && d.supplierId === supplier.id
  );
  const approvals = store.approvals.filter(
    (a) => a.organizationId === session.activeOrganizationId && a.supplierId === supplier.id
  );
  const activity = store.auditLogs.filter(
    (l) => l.organizationId === session.activeOrganizationId && l.targetId === supplier.id
  );

  return NextResponse.json({
    supplier: {
      ...supplier,
      registrationNumber: safeDecrypt(supplier.registrationNumber),
      taxReference: safeDecrypt(supplier.taxReference),
    },
    documents,
    approvals,
    activity,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "supplier:update")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (typeof body.newNote === "string" && body.newNote.trim().length > 0) {
      const { data: existing } = await supabase!
        .from("suppliers")
        .select("notes")
        .eq("id", id)
        .eq("organization_id", session.activeOrganizationId)
        .single();
      if (!existing) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
      const notes = Array.isArray(existing.notes) ? existing.notes : [];
      notes.unshift({
        id: makeId("note"),
        authorName: session.fullName,
        content: body.newNote.trim().slice(0, 1000),
        createdAt: new Date().toISOString(),
      });
      await supabase!.from("suppliers").update({ notes }).eq("id", id).eq("organization_id", session.activeOrganizationId);
      return NextResponse.json({ ok: true });
    }

    const parsed = supplierUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });
    }
    const patch: Record<string, unknown> = {};
    if (parsed.data.status) {
      patch.status = parsed.data.status;
      patch.is_archived = parsed.data.status === "archived";
    }
    if (parsed.data.companyName) patch.company_name = parsed.data.companyName;
    if (parsed.data.name) patch.name = parsed.data.name;
    if (parsed.data.registrationNumber !== undefined) {
      patch.registration_number = encryptSensitiveField(parsed.data.registrationNumber || null);
    }
    if (parsed.data.taxReference !== undefined) {
      patch.tax_reference = encryptSensitiveField(parsed.data.taxReference || null);
    }
    const { error } = await supabase!
      .from("suppliers")
      .update(patch)
      .eq("id", id)
      .eq("organization_id", session.activeOrganizationId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  if (typeof body.newNote === "string" && body.newNote.trim().length > 0) {
    const updated = mutateStore((store) => {
      const s = store.suppliers.find((item) => item.id === id);
      if (!s || !assertOrganizationAccess(session.activeOrganizationId, s.organizationId)) return null;
      const note = {
        id: makeId("note"),
        authorName: session.fullName,
        content: body.newNote.trim().slice(0, 1000),
        createdAt: new Date().toISOString(),
      };
      s.notes.unshift(note);
      s.updatedAt = note.createdAt;
      return s;
    });
    if (!updated) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
    return NextResponse.json({ supplier: updated });
  }

  const parsed = supplierUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });
  }

  const updated = mutateStore((store) => {
    const s = store.suppliers.find((item) => item.id === id);
    if (!s || !assertOrganizationAccess(session.activeOrganizationId, s.organizationId)) return null;
    const now = new Date().toISOString();
    Object.assign(s, {
      ...parsed.data,
      registrationNumber:
        parsed.data.registrationNumber === undefined
          ? s.registrationNumber
          : encryptSensitiveField(parsed.data.registrationNumber || null),
      taxReference:
        parsed.data.taxReference === undefined
          ? s.taxReference
          : encryptSensitiveField(parsed.data.taxReference || null),
      website: parsed.data.website === undefined ? s.website : parsed.data.website || null,
      isArchived: parsed.data.status === "archived" ? true : parsed.data.status ? false : s.isArchived,
      updatedAt: now,
    });
    return s;
  });

  if (!updated) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  return NextResponse.json({ supplier: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "supplier:archive")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase!
      .from("suppliers")
      .update({ status: "archived", is_archived: true })
      .eq("id", id)
      .eq("organization_id", session.activeOrganizationId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  const ok = mutateStore((store) => {
    const s = store.suppliers.find((item) => item.id === id);
    if (!s || !assertOrganizationAccess(session.activeOrganizationId, s.organizationId)) return false;
    s.status = "archived";
    s.isArchived = true;
    s.updatedAt = new Date().toISOString();
    return true;
  });

  if (!ok) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
