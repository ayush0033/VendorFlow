"use client";

import React, { useEffect, useState } from "react";
import { Check, MessageSquare, Plus, RotateCcw, X } from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { ApprovalStatusBadge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { APPROVAL_TYPES, APPROVAL_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { ApprovalRequest, Supplier } from "@/lib/types/domain";

export default function ApprovalsPage() {
  const { toast } = useToast();
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [decisionTarget, setDecisionTarget] = useState<{ item: ApprovalRequest; action: "approved" | "rejected" | "changes_requested" } | null>(null);
  const [comment, setComment] = useState("");
  const [form, setForm] = useState({
    supplierId: "",
    type: "new_supplier",
    title: "",
    description: "",
  });

  const load = async () => {
    const [aRes, sRes] = await Promise.all([
      fetch("/api/approvals"),
      fetch("/api/suppliers"),
    ]);
    const aData = await aRes.json();
    const sData = await sRes.json();
    setApprovals(aData.approvals ?? []);
    setSuppliers(sData.suppliers ?? []);
    if (!form.supplierId && sData.suppliers?.[0]?.id) {
      setForm((prev) => ({ ...prev, supplierId: sData.suppliers[0].id }));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    const res = await fetch(`/api/approvals/${decisionTarget.item.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: decisionTarget.action, comment }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Action blocked", description: data.error });
      return;
    }
    toast({ type: "success", title: `Request ${decisionTarget.action.replace("_", " ")}` });
    setDecisionTarget(null);
    setComment("");
    await load();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Failed to create request", description: data.error });
      return;
    }
    toast({ type: "success", title: "Approval request created" });
    setCreateOpen(false);
    setForm((prev) => ({ ...prev, title: "", description: "" }));
    await load();
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">
            Approval Workflows
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Structured review queue with independent reviewer policies and full audit timelines.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New Approval Request
        </Button>
      </div>

      <div className="space-y-4">
        {approvals.map((item) => (
          <div key={item.id} className="rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-subtle">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <ApprovalStatusBadge status={item.status} />
                  <span className="rounded-full bg-canvas border border-line px-2.5 py-0.5 text-[10px] font-medium text-ink-muted">
                    {APPROVAL_TYPE_LABELS[item.type]}
                  </span>
                </div>
                <h2 className="mt-2.5 text-base font-semibold text-ink">{item.title}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Supplier: <strong className="text-ink">{item.supplierName}</strong> • Requested by{" "}
                  {item.requestedByName} • Reviewer: {item.assignedReviewerName}
                </p>
                {item.description && <p className="mt-2 text-xs text-ink-muted leading-relaxed">{item.description}</p>}
              </div>

              {item.status === "pending" && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setDecisionTarget({ item, action: "approved" })}
                  >
                    <Check className="h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDecisionTarget({ item, action: "changes_requested" })}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Changes
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setDecisionTarget({ item, action: "rejected" })}
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              )}
            </div>

            {item.events.length > 0 && (
              <div className="mt-4 border-t border-line pt-3.5 space-y-2">
                {item.events.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-2.5 text-xs">
                    <MessageSquare className="h-3.5 w-3.5 mt-0.5 shrink-0 text-ink-subtle" />
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-ink">{ev.actorName}</span>{" "}
                      <span className="text-ink-muted">({ev.action.replace("_", " ")})</span>:{" "}
                      <span className="text-ink">{ev.comment}</span>
                    </div>
                    <span className="shrink-0 text-[10px] text-ink-subtle">{formatDateTime(ev.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={`Confirm: ${decisionTarget?.action.replace("_", " ") ?? ""}`}
        description={decisionTarget?.item.title}
        size="sm"
      >
        <form onSubmit={submitDecision} className="space-y-4">
          <div>
            <Label>Decision Comment *</Label>
            <Textarea required rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Explain the rationale for the audit record..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setDecisionTarget(null)}>Cancel</Button>
            <Button type="submit" size="sm">Submit Decision</Button>
          </div>
        </form>
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Approval Request" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <Label>Supplier *</Label>
            <Select required value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.companyName}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Type</Label>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {APPROVAL_TYPES.map((t) => (
                <option key={t} value={t}>{APPROVAL_TYPE_LABELS[t]}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Title *</Label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Approve updated insurance certificate" />
          </div>
          <div>
            <Label>Details</Label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Create Request</Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
