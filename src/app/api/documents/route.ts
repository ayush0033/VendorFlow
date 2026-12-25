import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { documentCreateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { computeDocumentStatus } from "@/lib/utils";

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? "all";
  const category = searchParams.get("category") ?? "all";
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();

  const store = readStore();
  let documents = store.documents
    .filter((d) => d.organizationId === session.activeOrganizationId)
    .map((d) => ({
      ...d,
      status: computeDocumentStatus(d.status, d.expirationDate),
    }));

  if (status !== "all") {
    documents = documents.filter((d) => d.status === status);
  }
  if (category !== "all") {
    documents = documents.filter((d) => d.category === category);
  }
  if (search) {
    documents = documents.filter(
      (d) =>
        d.name.toLowerCase().includes(search) ||
        d.supplierName.toLowerCase().includes(search) ||
        d.fileName.toLowerCase().includes(search)
    );
  }

  documents.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return NextResponse.json({ documents });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "document:upload")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = documentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid document metadata" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const created = mutateStore((store) => {
    const supplier = store.suppliers.find((s) => s.id === data.supplierId);
    if (!supplier || !assertOrganizationAccess(session.activeOrganizationId, supplier.organizationId)) {
      return null;
    }

    const now = new Date().toISOString();
    const safeFileName = data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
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
      status: computeDocumentStatus(data.status, data.expirationDate || null),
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

  if (!created) {
    return NextResponse.json({ error: "Supplier not found in active organization" }, { status: 404 });
  }

  return NextResponse.json({ document: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "document:verify")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? body.status : "";
  if (!id || !["valid", "rejected", "pending_review"].includes(status)) {
    return NextResponse.json({ error: "Invalid document update" }, { status: 400 });
  }

  const updated = mutateStore((store) => {
    const doc = store.documents.find((d) => d.id === id);
    if (!doc || !assertOrganizationAccess(session.activeOrganizationId, doc.organizationId)) {
      return null;
    }
    doc.status = computeDocumentStatus(status as "valid" | "rejected" | "pending_review", doc.expirationDate);
    doc.updatedAt = new Date().toISOString();
    return doc;
  });

  if (!updated) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  return NextResponse.json({ document: updated });
}
