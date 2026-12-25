"use client";

import React, { useEffect, useState } from "react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { formatDate } from "@/lib/utils";

interface OrgSummary {
  id: string;
  name: string;
  industry: string;
  country: string;
  memberCount: number;
  supplierCount: number;
  createdAt: string;
}

export default function MasterAdminOrganizationsPage() {
  const [orgs, setOrgs] = useState<OrgSummary[]>([]);

  useEffect(() => {
    fetch("/api/master-admin/overview")
      .then((r) => r.json())
      .then((d) => setOrgs(d.organizations ?? []));
  }, []);

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Organization Analytics</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Aggregate tenant metrics only. Individual supplier records and private documents stay isolated inside each organization.
        </p>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-subtle">
              <th className="pb-3 pr-4">Organization</th>
              <th className="pb-3 pr-4">Industry</th>
              <th className="pb-3 pr-4">Country</th>
              <th className="pb-3 pr-4">Members</th>
              <th className="pb-3 pr-4">Suppliers</th>
              <th className="pb-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {orgs.map((o) => (
              <tr key={o.id}>
                <td className="py-3.5 pr-4 font-semibold text-ink">{o.name}</td>
                <td className="py-3.5 pr-4 text-ink-muted">{o.industry}</td>
                <td className="py-3.5 pr-4 text-ink-muted">{o.country}</td>
                <td className="py-3.5 pr-4 tabular-nums font-medium">{o.memberCount}</td>
                <td className="py-3.5 pr-4 tabular-nums font-medium">{o.supplierCount}</td>
                <td className="py-3.5 text-ink-muted">{formatDate(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageTransition>
  );
}
