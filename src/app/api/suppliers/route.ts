import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { supplierCreateSchema } from "@/lib/validation/schemas";
import { hasPermission } from "@/lib/security/rbac";
import { buildSafeCsv } from "@/lib/security/csv";
import { decryptSensitiveField, encryptSensitiveField } from "@/lib/security/encryption";

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();
  const status = searchParams.get("status") ?? "";
  const category = searchParams.get("category") ?? "";
  const includeArchived = searchParams.get("archived") === "true";
  const format = searchParams.get("format");

  const store = readStore();
  let items = store.suppliers.filter(
    (s) => s.organizationId === session.activeOrganizationId
  );

  if (!includeArchived) {
    items = items.filter((s) => !s.isArchived && s.status !== "archived");
  }
  if (status && status !== "all") {
    items = items.filter((s) => s.status === status);
  }
  if (category && category !== "all") {
    items = items.filter((s) => s.categoryName === category || s.categoryId === category);
  }
  if (search) {
    items = items.filter(
      (s) =>
        s.name.toLowerCase().includes(search) ||
        s.companyName.toLowerCase().includes(search) ||
        s.email.toLowerCase().includes(search) ||
        s.country.toLowerCase().includes(search) ||
        s.categoryName.toLowerCase().includes(search)
    );
  }

  const enriched = items
    .map((supplier) => {
      const docs = store.documents.filter(
        (d) => d.organizationId === session.activeOrganizationId && d.supplierId === supplier.id
      );
      const hasExpired = docs.some((d) => d.status === "expired");
      const hasExpiring = docs.some((d) => d.status === "expiring_soon");
      const hasPending = docs.some((d) => d.status === "pending_review");
      const documentsSummary =
        docs.length === 0
          ? "missing"
          : hasExpired
            ? "expired"
            : hasExpiring
              ? "expiring_soon"
              : hasPending
                ? "pending_review"
                : "valid";
      return {
        ...supplier,
        registrationNumber: decryptSensitiveField(supplier.registrationNumber),
        taxReference: decryptSensitiveField(supplier.taxReference),
        documentCount: docs.length,
        documentsSummary,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (format === "csv") {
    const csv = buildSafeCsv(
      ["Company", "Contact", "Email", "Phone", "Category", "Country", "Status", "Documents Status", "Date Added"],
      enriched.map((s) => [
        s.companyName,
        s.name,
        s.email,
        s.phone,
        s.categoryName,
        s.country,
        s.status,
        s.documentsSummary,
        s.createdAt.slice(0, 10),
      ])
    );
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="vendorflow-suppliers.csv"',
      },
    });
  }

  return NextResponse.json({ suppliers: enriched, total: enriched.length });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "supplier:create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = supplierCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid supplier details" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const data = parsed.data;

  const created = mutateStore((store) => {
    const cat = data.categoryId
      ? store.categories.find(
          (c) => c.id === data.categoryId && c.organizationId === session.activeOrganizationId
        )
      : null;

    const supplier = {
      id: makeId("sup"),
      organizationId: session.activeOrganizationId,
      name: data.name,
      companyName: data.companyName,
      legalBusinessName: data.legalBusinessName || data.companyName,
      registrationNumber: encryptSensitiveField(data.registrationNumber || null),
      taxReference: encryptSensitiveField(data.taxReference || null),
      email: data.email,
      phone: data.phone,
      website: data.website || null,
      country: data.country,
      address: data.address || "",
      categoryId: cat?.id ?? null,
      categoryName: cat?.name ?? data.categoryName ?? "General",
      status: data.status,
      description: data.description || "",
      contacts: [
        {
          name: data.name,
          role: "Primary Contact",
          email: data.email,
          phone: data.phone,
          isPrimary: true,
        },
      ],
      notes: [],
      isArchived: data.status === "archived",
      isDemo: session.isDemo,
      createdAt: now,
      updatedAt: now,
    };

    store.suppliers.unshift(supplier);
    store.auditLogs.unshift({
      id: makeId("aud"),
      organizationId: session.activeOrganizationId,
      actorId: session.userId,
      actorEmail: session.email,
      scope: "organization",
      action: "supplier.created",
      targetType: "supplier",
      targetId: supplier.id,
      metadata: { companyName: supplier.companyName },
      createdAt: now,
    });
    return supplier;
  });

  return NextResponse.json({ supplier: created }, { status: 201 });
}
