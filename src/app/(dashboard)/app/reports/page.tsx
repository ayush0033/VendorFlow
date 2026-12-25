"use client";

import React, { useEffect, useState } from "react";
import {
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
import { Download, Printer } from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { DocumentStatusBadge } from "@/components/ui/badge";
import { daysUntil, formatDate } from "@/lib/utils";
import type { SupplierDocument } from "@/lib/types/domain";

const COLORS = ["#16B8A6", "#625BFF", "#14213D", "#F59E0B", "#EF4444", "#94A3B8"];

export default function ReportsPage() {
  const [data, setData] = useState<{
    metrics: Record<string, number>;
    statusDistribution: Array<{ name: string; value: number }>;
    documentCompliance: Array<{ name: string; value: number }>;
    upcomingExpirations: SupplierDocument[];
  } | null>(null);

  useEffect(() => {
    fetch("/api/reports")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return <div className="py-16 text-center text-sm text-ink-muted">Loading organization reports...</div>;
  }

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Organization-specific supplier, compliance, expiration, and approval reports.
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print Report
          </Button>
          <a
            href="/api/reports?type=suppliers&format=csv"
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-navy px-4 text-xs font-semibold text-white hover:bg-navy-600"
          >
            <Download className="h-3.5 w-3.5" /> Suppliers CSV
          </a>
          <a
            href="/api/reports?type=expiration&format=csv"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-ink hover:bg-canvas"
          >
            <Download className="h-3.5 w-3.5" /> Expiration CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ["Total Suppliers", data.metrics.totalSuppliers],
          ["Active Suppliers", data.metrics.activeSuppliers],
          ["Valid Documents", data.metrics.validDocuments],
          ["Approval Rate", `${data.metrics.approvalCompletionRate}%`],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-2xl border border-line bg-surface p-5 shadow-subtle">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-navy">{val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle">
          <h2 className="text-sm font-semibold text-ink mb-4">Supplier Status Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.statusDistribution} dataKey="value" nameKey="name" innerRadius={56} outerRadius={90} paddingAngle={3}>
                  {data.statusDistribution.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle">
          <h2 className="text-sm font-semibold text-ink mb-4">Document Compliance Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.documentCompliance}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#727B8D" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#727B8D" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#16B8A6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle overflow-x-auto">
        <h2 className="text-sm font-semibold text-ink mb-4">Expiration Report</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-subtle">
              <th className="pb-2.5 pr-4">Document</th>
              <th className="pb-2.5 pr-4">Supplier</th>
              <th className="pb-2.5 pr-4">Expiration Date</th>
              <th className="pb-2.5 pr-4">Days Remaining</th>
              <th className="pb-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {data.upcomingExpirations.map((doc) => {
              const days = daysUntil(doc.expirationDate);
              return (
                <tr key={doc.id}>
                  <td className="py-3 pr-4 font-medium text-ink">{doc.name}</td>
                  <td className="py-3 pr-4 text-ink-muted">{doc.supplierName}</td>
                  <td className="py-3 pr-4 text-ink-muted">{formatDate(doc.expirationDate)}</td>
                  <td className="py-3 pr-4 font-medium tabular-nums">
                    {days === null ? "—" : days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`}
                  </td>
                  <td className="py-3"><DocumentStatusBadge status={doc.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </PageTransition>
  );
}
