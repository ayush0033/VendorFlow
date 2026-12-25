import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore } from "@/lib/data/store";
import { computeDocumentStatus, daysUntil } from "@/lib/utils";
import { buildSafeCsv } from "@/lib/security/csv";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DocumentStatus } from "@/lib/constants";

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "summary";
  const format = searchParams.get("format");

  let suppliers: Array<{ companyName: string; categoryName: string; country: string; status: string; email: string; createdAt: string }> = [];
  let documents: Array<{ id: string; name: string; supplierName: string; category: string; status: DocumentStatus; expirationDate: string | null }> = [];
  let approvals: Array<{ status: string }> = [];
  let invitations: Array<{ status: string }> = [];
  let auditLogs: Array<{ id: string; action: string; actorEmail: string; createdAt: string }> = [];

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const orgId = session.activeOrganizationId;
    const [supRes, docRes, aprRes, invRes, logRes] = await Promise.all([
      supabase!.from("suppliers").select("company_name, country, status, email, created_at, supplier_categories(name)").eq("organization_id", orgId).eq("is_archived", false),
      supabase!.from("supplier_documents").select("id, name, category, status, expiration_date, suppliers(company_name)").eq("organization_id", orgId).is("deleted_at", null),
      supabase!.from("approval_requests").select("status").eq("organization_id", orgId),
      supabase!.from("supplier_invitations").select("status").eq("organization_id", orgId),
      supabase!.from("audit_logs").select("id, action, actor_email, created_at").eq("organization_id", orgId).order("created_at", { ascending: false }).limit(20),
    ]);

    suppliers = (supRes.data ?? []).map((s) => ({
      companyName: s.company_name,
      categoryName: (s.supplier_categories as { name?: string } | null)?.name ?? "General",
      country: s.country,
      status: s.status,
      email: s.email,
      createdAt: s.created_at,
    }));
    documents = (docRes.data ?? []).map((d) => ({
      id: d.id,
      name: d.name,
      supplierName: (d.suppliers as { company_name?: string } | null)?.company_name ?? "Supplier",
      category: d.category,
      status: computeDocumentStatus(d.status as DocumentStatus, d.expiration_date),
      expirationDate: d.expiration_date,
    }));
    approvals = aprRes.data ?? [];
    invitations = invRes.data ?? [];
    auditLogs = (logRes.data ?? []).map((l) => ({
      id: l.id,
      action: l.action,
      actorEmail: l.actor_email,
      createdAt: l.created_at,
    }));
  } else {
    const store = readStore();
    const orgId = session.activeOrganizationId;
    suppliers = store.suppliers.filter((s) => s.organizationId === orgId && !s.isArchived);
    documents = store.documents
      .filter((d) => d.organizationId === orgId)
      .map((d) => ({ ...d, status: computeDocumentStatus(d.status, d.expirationDate) }));
    approvals = store.approvals.filter((a) => a.organizationId === orgId);
    invitations = store.invitations.filter((i) => i.organizationId === orgId);
    auditLogs = store.auditLogs.filter((l) => l.organizationId === orgId).slice(0, 20);
  }

  if (format === "csv") {
    if (type === "expiration") {
      const csv = buildSafeCsv(
        ["Document", "Supplier", "Category", "Status", "Expiration Date", "Days Remaining"],
        documents.map((d) => [d.name, d.supplierName, d.category, d.status, d.expirationDate ?? "None", daysUntil(d.expirationDate) ?? "—"])
      );
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="vendorflow-expiration-report.csv"',
        },
      });
    }
    const csv = buildSafeCsv(
      ["Supplier", "Category", "Country", "Status", "Email", "Added"],
      suppliers.map((s) => [s.companyName, s.categoryName, s.country, s.status, s.email, String(s.createdAt).slice(0, 10)])
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="vendorflow-${type}-report.csv"`,
      },
    });
  }

  const statusDistribution = Object.entries(
    suppliers.reduce<Record<string, number>>((acc, s) => {
      acc[s.status] = (acc[s.status] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name: name.replace("_", " "), value }));

  const documentCompliance = Object.entries(
    documents.reduce<Record<string, number>>((acc, d) => {
      acc[d.status] = (acc[d.status] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name: name.replace("_", " "), value }));

  const approvalCompleted = approvals.filter((a) => a.status === "approved").length;
  const approvalRate = approvals.length > 0 ? Math.round((approvalCompleted / approvals.length) * 100) : 0;

  return NextResponse.json({
    metrics: {
      totalSuppliers: suppliers.length,
      activeSuppliers: suppliers.filter((s) => s.status === "approved").length,
      pendingOnboarding:
        invitations.filter((i) => i.status === "pending" || i.status === "in_progress").length +
        suppliers.filter((s) => s.status === "invited" || s.status === "submitted").length,
      pendingApprovals: approvals.filter((a) => a.status === "pending").length,
      expiringDocuments: documents.filter((d) => d.status === "expiring_soon").length,
      expiredDocuments: documents.filter((d) => d.status === "expired").length,
      validDocuments: documents.filter((d) => d.status === "valid").length,
      totalDocuments: documents.length,
      approvalCompletionRate: approvalRate,
    },
    statusDistribution,
    documentCompliance,
    upcomingExpirations: documents
      .filter((d) => d.expirationDate !== null)
      .sort((a, b) => (daysUntil(a.expirationDate) ?? 999) - (daysUntil(b.expirationDate) ?? 999))
      .slice(0, 12),
    approvals,
    auditLogs,
    suppliers: suppliers.slice(0, 12),
    isDemo: session.isDemo,
  });
}
