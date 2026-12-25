"use client";

import React, { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { ROLE_LABELS } from "@/lib/constants";
import type { OrganizationMember } from "@/lib/types/domain";

export default function TeamPage() {
  const { toast } = useToast();
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"org_admin" | "procurement_manager" | "employee" | "supplier">("procurement_manager");

  const load = async () => {
    const res = await fetch("/api/team");
    if (res.ok) {
      const data = await res.json();
      setMembers(data.members ?? []);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, fullName, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Could not invite member", description: data.error });
      return;
    }
    toast({ type: "success", title: "Team member invited" });
    setOpen(false);
    setEmail("");
    setFullName("");
    await load();
  };

  const changeRole = async (id: string, nextRole: string) => {
    const res = await fetch("/api/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role: nextRole }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Role updated" });
      await load();
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Team Members</h1>
          <p className="mt-1 text-sm text-ink-muted">Manage workspace roles and organization access.</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <UserPlus className="h-3.5 w-3.5" /> Invite Member
        </Button>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-subtle">
              <th className="pb-3 pr-4">Member</th>
              <th className="pb-3 pr-4">Email</th>
              <th className="pb-3 pr-4">Role</th>
              <th className="pb-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="py-3.5 pr-4 font-semibold text-ink">{m.fullName}</td>
                <td className="py-3.5 pr-4 text-ink-muted">{m.email}</td>
                <td className="py-3.5 pr-4">
                  {m.role === "org_owner" ? (
                    <Badge variant="navy">{ROLE_LABELS.org_owner}</Badge>
                  ) : (
                    <Select
                      value={m.role}
                      onChange={(e) => changeRole(m.id, e.target.value)}
                      className="w-48 rounded-full py-1 text-xs"
                    >
                      <option value="org_admin">Organization Administrator</option>
                      <option value="procurement_manager">Procurement Manager</option>
                      <option value="employee">Employee</option>
                      <option value="supplier">Supplier</option>
                    </Select>
                  )}
                </td>
                <td className="py-3.5">
                  <Badge variant={m.status === "active" ? "teal" : "amber"}>{m.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Invite Team Member" size="sm">
        <form onSubmit={invite} className="space-y-4">
          <div>
            <Label>Full Name *</Label>
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <Label>Work Email *</Label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label>Role</Label>
            <Select value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
              <option value="org_admin">Organization Administrator</option>
              <option value="procurement_manager">Procurement Manager</option>
              <option value="employee">Employee</option>
              <option value="supplier">Supplier</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Send Invite</Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
