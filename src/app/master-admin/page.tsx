"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Building2, CheckCircle2, FileText, ShieldAlert, Users } from "lucide-react";
import { CountUp, PageTransition } from "@/components/motion/MotionPrimitives";
import { Badge } from "@/components/ui/badge";

interface OverviewData {
  metrics: Record<string, number>;
  systemStatus: Record<string, boolean>;
  contactSubmissions: Array<{ id: string; category: string; name: string; email: string; subject: string; createdAt: string }>;
}

export default function MasterAdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    fetch("/api/master-admin/overview")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return <div className="py-16 text-center text-sm text-ink-muted">Loading platform overview...</div>;
  }

  const m = data.metrics;
  const s = data.systemStatus;

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">
          Platform Overview
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Aggregate product metrics and system health. Private tenant supplier documents are intentionally excluded.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Registered Users", value: m.totalUsers, icon: Users },
          { label: "Organizations", value: m.totalOrganizations, icon: Building2 },
          { label: "Total Suppliers", value: m.totalSuppliers, icon: Activity },
          { label: "Documents Tracked", value: m.totalDocuments, icon: FileText },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-line bg-surface p-5 shadow-subtle">
              <div className="flex items-center justify-between text-ink-muted">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="h-4 w-4 text-brand" />
              </div>
              <p className="mt-3 text-3xl font-bold tabular-nums text-navy">
                <CountUp value={card.value ?? 0} />
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ["Active Users", m.activeUsers],
          ["Onboarding Requests", m.totalOnboardingRequests],
          ["Total Approvals", m.totalApprovals],
          ["Logged Errors", m.errorCount],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-[11px] font-medium text-ink-muted">{label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-ink">{val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">System &amp; Integration Health</h2>
            <Link href="/master-admin/settings" className="text-xs font-medium text-brand hover:underline">Manage →</Link>
          </div>
          {[
            ["Supabase PostgreSQL & Auth", s.supabaseConfigured],
            ["AES-256-GCM Encryption Key", s.encryptionKeyConfigured],
            ["Resend Transactional Email", s.resendConfigured],
            ["Google OAuth Provider", s.googleAuthConfigured],
            ["MASTER_ADMIN_EMAIL Configured", s.masterAdminConfigured],
            ["Scheduled Expiry CRON_SECRET", s.cronSecretConfigured],
          ].map(([label, ok]) => (
            <div key={String(label)} className="flex items-center justify-between border-b border-line/60 pb-2.5 last:border-0 text-xs">
              <span className="font-medium text-ink">{label}</span>
              <Badge variant={ok ? "teal" : "amber"}>
                {ok ? <><CheckCircle2 className="h-3 w-3" /> Configured</> : <><ShieldAlert className="h-3 w-3" /> Needs setup</>}
              </Badge>
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle">
          <h2 className="text-sm font-semibold text-ink mb-3">Recent Contact &amp; Custom Requests</h2>
          <div className="space-y-3">
            {data.contactSubmissions.map((c) => (
              <div key={c.id} className="rounded-xl border border-line bg-canvas/50 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{c.subject}</span>
                  <Badge variant="brand">{c.category.replace("_", " ")}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-ink-muted">{c.name} ({c.email})</p>
              </div>
            ))}
            {data.contactSubmissions.length === 0 && (
              <p className="text-xs text-ink-muted">No contact submissions received yet.</p>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
