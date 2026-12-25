"use client";

import React, { useEffect, useState } from "react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { AuditLog } from "@/lib/types/domain";

export default function MasterAdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    fetch("/api/master-admin/overview")
      .then((r) => r.json())
      .then((d) => setLogs(d.auditLogs ?? []));
  }, []);

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Privileged Audit Logs</h1>
        <p className="mt-1 text-sm text-ink-muted">Every administrative and security-sensitive action is recorded here.</p>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-subtle">
              <th className="pb-3 pr-4">Timestamp</th>
              <th className="pb-3 pr-4">Actor</th>
              <th className="pb-3 pr-4">Scope</th>
              <th className="pb-3 pr-4">Action</th>
              <th className="pb-3">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="py-3 pr-4 text-ink-muted whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                <td className="py-3 pr-4 font-medium text-ink">{log.actorEmail}</td>
                <td className="py-3 pr-4"><Badge variant="brand">{log.scope}</Badge></td>
                <td className="py-3 pr-4 font-mono text-[11px] text-ink">{log.action}</td>
                <td className="py-3 text-ink-muted">{log.targetType}: {log.targetId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageTransition>
  );
}
