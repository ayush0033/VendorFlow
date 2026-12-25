import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { supplierCreateSchema } from "@/lib/validation/schemas";
import { hasPermission } from "@/lib/security/rbac";
import { buildSafeCsv } from "@/lib/security/csv";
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

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") ?? "").trim().toLowerCase();
  const status = searchParams.get("status") ?? "";
  const category = searchParams.get("category") ?? "";
  const includeArchived = searchParams.get("archived") === "true";
  const format = searchParams.get("format");

  let enriched: Array<Record<string, unknown> & {
    companyName: string; name: string; email: string; phone: string;
    categoryName: string; country: string; status: string;
    documentsSummary: string; createdAt: string;
  }> = [];

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 500 });

    let query = supabase
      .from("suppliers")
      .select("*, supplier_categories(name)")
      .eq("organization_id", session.activeOrganizationId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (!includeArchived) query = query.eq("is_archived", false);
    if (status && status !== "all") query = query.eq("status", status);

    const [{ data: rows }, { data: docs }] = await Promise.all([
      query,
      supabase
        .from("supplier_documents")
        .select("supplier_id, status")
        .eq("organization_id", session.activeOrganizationId)
        .is("deleted_at", null),
    ]);

    enriched = (rows ?? [])
      .map((s) => {
        const sDocs = (docs ?? []).filter((d) => d.supplier_id === s.id);
        const documentsSummary =
          sDocs.length === 0
            ? "missing"
            : sDocs.some((d) => d.status === "expired")
              ? "expired"
              : sDocs.some((d) => d.status === "expiring_soon")
                ? "expiring_soon"
                : sDocs.some((d) => d.status === "pending_review")
                  ? "pending_review"
                  : "valid";
        const catJoin = s.supplier_categories as { name?: string } | null;
        return {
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
          documentCount: sDocs.length,
          documentsSummary,
        };
      })
      .filter((s) => (category && category !== "all" ? s.categoryName === category || s.categoryId === category : true))
      .filter((s) =>
        search
          ? `${s.name} ${s.companyName} ${s.email} ${s.country} ${s.categoryName}`.toLowerCase().includes(search)
          : true
      );
  } else {
    const store = readStore();
    let items = store.suppliers.filter((s) => s.organizationId === session.activeOrganizationId);
    if (!includeArchived) items = items.filter((s) => !s.isArchived && s.status !== "archived");
    if (status && status !== "all") items = items.filter((s) => s.status === status);
    if (category && category !== "all") items = items.filter((s) => s.categoryName === category || s.categoryId === category);
    if (search) {
      items = items.filter((s) =>
        `${s.name} ${s.companyName} ${s.email} ${s.country} ${s.categoryName}`.toLowerCase().includes(search)
      );
    }

    enriched = items
      .map((supplier) => {
        const docs = store.documents.filter(
          (d) => d.organizationId === session.activeOrganizationId && d.supplierId === supplier.id
        );
        const documentsSummary =
          docs.length === 0
            ? "missing"
            : docs.some((d) => d.status === "expired")
              ? "expired"
              : docs.some((d) => d.status === "expiring_soon")
                ? "expiring_soon"
                : docs.some((d) => d.status === "pending_review")
                  ? "pending_review"
                  : "valid";
        return {
          ...supplier,
          registrationNumber: safeDecrypt(supplier.registrationNumber),
          taxReference: safeDecrypt(supplier.taxReference),
          documentCount: docs.length,
          documentsSummary,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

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
        String(s.createdAt).slice(0, 10),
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
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "supplier:create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = supplierCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid supplier details" }, { status: 400 });
  }

  const data = parsed.data;
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: created, error } = await supabase!
      .from("suppliers")
      .insert({
        organization_id: session.activeOrganizationId,
        category_id: data.categoryId || null,
        name: data.name,
        company_name: data.companyName,
        legal_business_name: data.legalBusinessName || data.companyName,
        registration_number: encryptSensitiveField(data.registrationNumber || null),
        tax_reference: encryptSensitiveField(data.taxReference || null),
        email: data.email,
        phone: data.phone,
        website: data.website || null,
        country: data.country,
        address: data.address || "",
        status: data.status,
        description: data.description || "",
        contacts: [{ name: data.name, role: "Primary Contact", email: data.email, phone: data.phone, isPrimary: true }],
        notes: [],
        is_archived: data.status === "archived",
      })
      .select("*")
      .single();

    if (error || !created) {
      return NextResponse.json({ error: error?.message ?? "Failed to create supplier" }, { status: 400 });
    }

    return NextResponse.json(
      {
        supplier: {
          id: created.id,
          organizationId: created.organization_id,
          name: created.name,
          companyName: created.company_name,
          status: created.status,
          email: created.email,
          phone: created.phone,
          country: created.country,
          createdAt: created.created_at,
        },
      },
      { status: 201 }
    );
  }

  const created = mutateStore((store) => {
    const cat = data.categoryId
      ? store.categories.find((c) => c.id === data.categoryId && c.organizationId === session.activeOrganizationId)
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
      contacts: [{ name: data.name, role: "Primary Contact", email: data.email, phone: data.phone, isPrimary: true }],
      notes: [],
      isArchived: data.status === "archived",
      isDemo: session.isDemo,
      createdAt: now,
      updatedAt: now,
    };

    store.suppliers.unshift(supplier);
    return supplier;
  });

  return NextResponse.json({ supplier: created }, { status: 201 });
}
