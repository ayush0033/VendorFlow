import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore } from "@/lib/data/store";
import { computeDocumentStatus, daysUntil } from "@/lib/utils";
import { buildSafeCsv } from "@/lib/security/csv";

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "summary";
  const format = searchParams.get("format");

  const store = readStore();
  const orgId = session.activeOrganizationId;
  const suppliers = store.suppliers.filter((s) => s.organizationId === orgId && !s.isArchived);
  const documents = store.documents
    .filter((d) => d.organizationId === orgId)
    .map((d) => ({ ...d, status: computeDocumentStatus(d.status, d.expirationDate) }));
  const approvals = store.approvals.filter((a) => a.organizationId === orgId);
  const invitations = store.invitations.filter((i) => i.organizationId === orgId);
  const auditLogs = store.auditLogs.filter((l) => l.organizationId === orgId).slice(0, 30);

  if (format === "csv") {
    if (type === "expiration") {
      const csv = buildSafeCsv(
        ["Document", "Supplier", "Category", "Status", "Expiration Date", "Days Remaining"],
        documents.map((d) => [
          d.name,
          d.supplierName,
          d.category,
          d.status,
          d.expirationDate ?? "None",
          daysUntil(d.expirationDate) ?? "—",
        ])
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
      suppliers.map((s) => [s.companyName, s.categoryName, s.country, s.status, s.email, s.createdAt.slice(0, 10)])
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
      pendingOnboarding: invitations.filter((i) => i.status === "pending" || i.status === "in_progress").length + suppliers.filter((s) => s.status === "invited" || s.status === "submitted").length,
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
