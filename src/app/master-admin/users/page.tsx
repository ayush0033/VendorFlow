"use client";

import React, { useEffect, useState } from "react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  status: "active" | "suspended";
  emailVerified: boolean;
  isMasterAdmin: boolean;
  lastActiveAt: string;
  createdAt: string;
  memberships: Array<{ organizationName: string; role: string; status: string }>;
}

export default function MasterAdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/master-admin/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users ?? []);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleStatus = async (user: AdminUserRow) => {
    const next = user.status === "active" ? "suspended" : "active";
    const res = await fetch("/api/master-admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, status: next }),
    });
    if (res.ok) {
      toast({ type: "success", title: `Account ${next}` });
      await load();
    } else {
      toast({ type: "error", title: "Action failed" });
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">User Management</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Limited account management without exposing passwords, tokens, or private supplier documents.
        </p>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-subtle">
              <th className="pb-3 pr-4">User</th>
              <th className="pb-3 pr-4">Organizations</th>
              <th className="pb-3 pr-4">Verified</th>
              <th className="pb-3 pr-4">Joined</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3.5 pr-4 whitespace-nowrap">
                  <p className="font-semibold text-ink">{u.fullName}</p>
                  <p className="text-[11px] text-ink-muted">{u.email}</p>
                </td>
                <td className="py-3.5 pr-4">
                  <div className="flex flex-wrap gap-1">
                    {u.memberships.map((m, idx) => (
                      <Badge key={idx} variant="slate">{m.organizationName}</Badge>
                    ))}
                  </div>
                </td>
                <td className="py-3.5 pr-4">
                  <Badge variant={u.emailVerified ? "teal" : "amber"}>{u.emailVerified ? "Verified" : "Pending"}</Badge>
                </td>
                <td className="py-3.5 pr-4 text-ink-muted whitespace-nowrap">{formatDate(u.createdAt)}</td>
                <td className="py-3.5 pr-4">
                  <Badge variant={u.status === "active" ? "teal" : "rose"}>{u.status}</Badge>
                </td>
                <td className="py-3.5 text-right whitespace-nowrap">
                  {u.isMasterAdmin ? (
                    <Badge variant="brand">Master Admin</Badge>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => toggleStatus(u)}>
                      {u.status === "active" ? "Suspend" : "Reactivate"}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageTransition>
  );
}
