"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  FileWarning,
  Plus,
  Search,
  Settings2,
} from "lucide-react";
import { CountUp, PageTransition } from "@/components/motion/MotionPrimitives";
import { CategoryPill, SupplierStatusBadge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { Supplier, SupplierDocument } from "@/lib/types/domain";

interface ReportSummary {
  metrics: {
    totalSuppliers: number;
    activeSuppliers: number;
    pendingOnboarding: number;
    pendingApprovals: number;
    expiringDocuments: number;
    expiredDocuments: number;
    validDocuments: number;
    totalDocuments: number;
    approvalCompletionRate: number;
  };
  statusDistribution: Array<{ name: string; value: number }>;
  documentCompliance: Array<{ name: string; value: number }>;
  upcomingExpirations: SupplierDocument[];
  auditLogs: Array<{ id: string; action: string; actorEmail: string; createdAt: string }>;
}

const CHART_COLORS = ["#16B8A6", "#625BFF", "#14213D", "#F59E0B", "#EF4444", "#94A3B8"];

export default function DashboardOverviewPage() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [documents, setDocuments] = useState<SupplierDocument[]>([]);
  const [search, setSearch] = useState("");
  const [docSearch, setDocSearch] = useState("");
  const [range, setRange] = useState<"30d" | "90d" | "all">("30d");

  useEffect(() => {
    Promise.all([
      fetch("/api/reports").then((r) => r.json()),
      fetch("/api/suppliers").then((r) => r.json()),
      fetch("/api/documents").then((r) => r.json()),
    ])
      .then(([rep, sup, doc]) => {
        setSummary(rep);
        setSuppliers(sup.suppliers ?? []);
        setDocuments(doc.documents ?? []);
      })
      .catch(() => {});
  }, []);

  if (!summary) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-56 w-full rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="lg:col-span-7 h-80 rounded-3xl" />
          <Skeleton className="lg:col-span-5 h-80 rounded-3xl" />
        </div>
      </div>
    );
  }

  const m = summary.metrics;
  const filteredSuppliers = suppliers
    .filter((s) =>
      `${s.companyName} ${s.categoryName} ${s.country}`.toLowerCase().includes(search.toLowerCase())
    )
    .slice(0, 7);

  const filteredDocs = documents
    .filter((d) =>
      `${d.name} ${d.supplierName}`.toLowerCase().includes(docSearch.toLowerCase())
    )
    .slice(0, 6);

  // Build real trend chart chronologically from supplier additions and document uploads
  const monthMap: Record<string, { sortKey: number; label: string; suppliers: number; documents: number }> = {};
  const addPoint = (iso: string, field: "suppliers" | "documents") => {
    const d = new Date(iso);
    const sortKey = d.getFullYear() * 100 + d.getMonth();
    const label = d.toLocaleDateString("en-US", { month: "short" });
    if (!monthMap[sortKey]) monthMap[sortKey] = { sortKey, label, suppliers: 0, documents: 0 };
    monthMap[sortKey][field] += 1;
  };
  suppliers.forEach((s) => addPoint(s.createdAt, "suppliers"));
  documents.forEach((d) => addPoint(d.createdAt, "documents"));
  const trendData = Object.values(monthMap)
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-6);

  return (
    <PageTransition className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">
          Suppliers Overview
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          See real-time supplier status, onboarding activity, and compliance documents across your organization.
        </p>
      </div>

      {/* Top Full-Width Overview Card (modeled on airy modern B2B SaaS layout) */}
      <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-subtle">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-base font-semibold text-ink">Overview</h2>
          <div className="flex items-center gap-2">
            <Link
              href="/app/settings"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-muted hover:text-ink hover:bg-canvas"
              aria-label="Workspace settings"
            >
              <Settings2 className="h-4 w-4" />
            </Link>
            <div className="relative inline-flex items-center">
              <select
                value={range}
                onChange={(e) => setRange(e.target.value as "30d" | "90d" | "all")}
                aria-label="Date range"
                className="h-9 appearance-none rounded-full border border-line bg-surface pl-4 pr-8 py-0 text-xs font-medium leading-9 text-ink outline-none hover:border-line-strong cursor-pointer"
              >
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="all">All records</option>
              </select>
              <span className="pointer-events-none absolute right-3 text-[10px] text-ink-muted" aria-hidden="true">
                ▾
              </span>
            </div>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/api/suppliers?format=csv"
              download="vendorflow-suppliers.csv"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-600 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Left: Trend Chart */}
          <div className="xl:col-span-5 flex flex-col justify-between rounded-2xl border border-line/80 bg-canvas/35 p-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-bold tabular-nums tracking-tight text-ink">
                <CountUp value={m.totalSuppliers} />
              </span>
              <span className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                {m.activeSuppliers} active
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">Supplier additions &amp; document uploads</p>
            <div className="mt-3 h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData.length > 0 ? trendData : [{ label: "Now", suppliers: m.totalSuppliers, documents: m.totalDocuments }]}>
                  <defs>
                    <linearGradient id="dashTeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16B8A6" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#16B8A6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#727B8D" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #E6E9F0", fontSize: "12px" }} />
                  <Area type="monotone" dataKey="suppliers" name="Suppliers" stroke="#16B8A6" strokeWidth={2} fill="url(#dashTeal)" />
                  <Area type="monotone" dataKey="documents" name="Documents" stroke="#625BFF" strokeDasharray="4 4" strokeWidth={1.8} fill="transparent" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right: 4 Nested KPI Cards */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                label: "Active Suppliers",
                value: m.activeSuppliers,
                pill: `${m.totalSuppliers} total`,
                pillCls: "bg-teal-50 text-teal-700 border-teal-200",
                icon: Building2,
                href: "/app/suppliers",
              },
              {
                label: "Onboarding",
                value: m.pendingOnboarding,
                pill: "In pipeline",
                pillCls: "bg-brand-50 text-brand-700 border-brand-200",
                icon: CheckCircle2,
                href: "/app/onboarding",
              },
              {
                label: "Approvals",
                value: m.pendingApprovals,
                pill: `${m.approvalCompletionRate}% rate`,
                pillCls: "bg-amber-50 text-amber-700 border-amber-200",
                icon: AlertTriangle,
                href: "/app/approvals",
              },
              {
                label: "Docs Attention",
                value: m.expiringDocuments + m.expiredDocuments,
                pill: `${m.expiredDocuments} expired`,
                pillCls: m.expiredDocuments > 0 ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-teal-50 text-teal-700 border-teal-200",
                icon: FileWarning,
                href: "/app/documents",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 transition-all hover:border-line-strong hover:shadow-card"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-ink-muted">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 text-[11px] font-medium text-ink-muted leading-snug">{card.label}</span>
                  </div>
                  <div className="mt-5">
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      <CountUp value={card.value} />
                    </p>
                    <span className={cn("mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold", card.pillCls)}>
                      {card.pill}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Asymmetric Two-Column Workspace */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left (~62%): Supplier Management Table Card */}
        <div className="xl:col-span-7 rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-subtle flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-ink">Supplier Management</h2>
            <Link
              href="/app/suppliers"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-600 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add New Supplier
            </Link>
          </div>

          <div className="flex items-center gap-2 mb-4">
            <div className="relative flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search suppliers..."
                className="w-full rounded-full border border-line bg-canvas pl-9 pr-4 py-1.5 text-xs outline-none focus:border-brand/50"
              />
            </div>
            <Link
              href="/app/suppliers"
              className="rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-canvas"
            >
              View all
            </Link>
          </div>

          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] font-medium text-ink-subtle">
                  <th className="pb-2.5 pr-3">Company</th>
                  <th className="pb-2.5 pr-3">Category</th>
                  <th className="pb-2.5 pr-3">Country</th>
                  <th className="pb-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {filteredSuppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-3 pr-3 font-medium text-ink whitespace-nowrap">
                      <Link href={`/app/suppliers/${s.id}`} className="hover:text-brand transition-colors">
                        {s.companyName}
                      </Link>
                    </td>
                    <td className="py-3 pr-3">
                      <CategoryPill category={s.categoryName} />
                    </td>
                    <td className="py-3 pr-3 text-ink-muted whitespace-nowrap">{s.country}</td>
                    <td className="py-3">
                      <SupplierStatusBadge status={s.status} />
                    </td>
                  </tr>
                ))}
                {filteredSuppliers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-xs text-ink-muted">
                      No matching suppliers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right (~38%): Agreement Contracts / Documents Miniature Preview Grid */}
        <div className="xl:col-span-5 rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-subtle flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-ink">
              Compliance Documents{" "}
              <span className="text-sm font-normal text-ink-muted">({documents.length})</span>
            </h2>
            <Link href="/app/documents" className="text-xs font-medium text-brand hover:underline">
              Open vault
            </Link>
          </div>

          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
            <input
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full rounded-full border border-line bg-canvas pl-9 pr-4 py-1.5 text-xs outline-none focus:border-brand/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {filteredDocs.map((doc) => {
              const needsUpdate = doc.status === "expired" || doc.status === "expiring_soon" || doc.status === "rejected";
              return (
                <Link
                  key={doc.id}
                  href="/app/documents"
                  className="group relative rounded-2xl border border-line bg-canvas/45 p-3 transition-all hover:border-brand/35 hover:bg-surface hover:shadow-card"
                >
                  <div className="relative h-20 rounded-xl border border-line/80 bg-surface p-2.5 overflow-hidden">
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-2/3 rounded bg-slate-200" />
                      <div className="h-1 w-full rounded bg-slate-100" />
                      <div className="h-1 w-5/6 rounded bg-slate-100" />
                      <div className="h-1 w-3/4 rounded bg-slate-100" />
                      <div className="h-1 w-1/2 rounded bg-slate-100" />
                    </div>
                    {needsUpdate && (
                      <span className="absolute left-2 top-2 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                        Need update
                      </span>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-navy/5 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="rounded-full bg-navy px-3.5 py-1 text-[11px] font-semibold text-white shadow-card">
                        View
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 truncate text-xs font-semibold text-ink">{doc.supplierName}</p>
                  <p className="truncate text-[10px] text-ink-muted">{doc.name}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Secondary Analytics + Activity Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-ink mb-3">Supplier Status Distribution</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary.statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {summary.statusDistribution.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #E6E9F0", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-ink mb-3">Document Compliance</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.documentCompliance}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#727B8D" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#727B8D" }} axisLine={false} tickLine={false} width={24} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #E6E9F0", fontSize: "12px" }} />
                <Bar dataKey="value" fill="#625BFF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle">
          <h3 className="text-sm font-semibold text-ink mb-3">Recent Activity</h3>
          <div className="space-y-3">
            {summary.auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-2 border-b border-line/60 pb-2.5 last:border-0">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink truncate">
                    {log.action.replace(".", " → ").replace(/_/g, " ")}
                  </p>
                  <p className="text-[11px] text-ink-muted truncate">{log.actorEmail}</p>
                </div>
                <span className="shrink-0 text-[10px] text-ink-subtle">{formatRelativeTime(log.createdAt)}</span>
              </div>
            ))}
            {summary.auditLogs.length === 0 && (
              <p className="text-xs text-ink-muted">No recent activity recorded yet.</p>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
