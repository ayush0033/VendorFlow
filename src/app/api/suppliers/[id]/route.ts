import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { supplierUpdateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { decryptSensitiveField, encryptSensitiveField } from "@/lib/security/encryption";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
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
      registrationNumber: decryptSensitiveField(supplier.registrationNumber),
      taxReference: decryptSensitiveField(supplier.taxReference),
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
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "supplier:update")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));

  // Handle adding an internal note
  if (typeof body.newNote === "string" && body.newNote.trim().length > 0) {
    const updated = mutateStore((store) => {
      const s = store.suppliers.find((item) => item.id === id);
      if (!s || !assertOrganizationAccess(session.activeOrganizationId, s.organizationId)) {
        return null;
      }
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
    if (!s || !assertOrganizationAccess(session.activeOrganizationId, s.organizationId)) {
      return null;
    }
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
    store.auditLogs.unshift({
      id: makeId("aud"),
      organizationId: session.activeOrganizationId,
      actorId: session.userId,
      actorEmail: session.email,
      scope: "organization",
      action: parsed.data.status ? `supplier.status_${parsed.data.status}` : "supplier.updated",
      targetType: "supplier",
      targetId: s.id,
      metadata: { companyName: s.companyName },
      createdAt: now,
    });
    return s;
  });

  if (!updated) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  return NextResponse.json({ supplier: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "supplier:archive")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const ok = mutateStore((store) => {
    const s = store.suppliers.find((item) => item.id === id);
    if (!s || !assertOrganizationAccess(session.activeOrganizationId, s.organizationId)) {
      return false;
    }
    s.status = "archived";
    s.isArchived = true;
    s.updatedAt = new Date().toISOString();
    store.auditLogs.unshift({
      id: makeId("aud"),
      organizationId: session.activeOrganizationId,
      actorId: session.userId,
      actorEmail: session.email,
      scope: "organization",
      action: "supplier.archived",
      targetType: "supplier",
      targetId: s.id,
      metadata: { companyName: s.companyName },
      createdAt: s.updatedAt,
    });
    return true;
  });

  if (!ok) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
