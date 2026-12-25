"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, FileText, Globe, Mail, MapPin, Phone, Plus } from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { ApprovalStatusBadge, CategoryPill, DocumentStatusBadge, SupplierStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { DOCUMENT_CATEGORY_LABELS, SUPPLIER_STATUSES } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { ApprovalRequest, AuditLog, Supplier, SupplierDocument } from "@/lib/types/domain";

export default function SupplierDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { toast } = useToast();

  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [documents, setDocuments] = useState<SupplierDocument[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [activity, setActivity] = useState<AuditLog[]>([]);
  const [newNote, setNewNote] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await fetch(`/api/suppliers/${id}`);
    if (res.ok) {
      const data = await res.json();
      setSupplier(data.supplier);
      setDocuments(data.documents ?? []);
      setApprovals(data.approvals ?? []);
      setActivity(data.activity ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (id) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const updateStatus = async (status: string) => {
    const res = await fetch(`/api/suppliers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Status updated" });
      await load();
    }
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    const res = await fetch(`/api/suppliers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newNote }),
    });
    if (res.ok) {
      setNewNote("");
      toast({ type: "success", title: "Note added" });
      await load();
    }
  };

  if (loading) return <div className="py-16 text-center text-sm text-ink-muted">Loading supplier profile...</div>;
  if (!supplier) return <div className="py-16 text-center text-sm text-ink-muted">Supplier not found.</div>;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/app/suppliers" className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to suppliers
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">{supplier.companyName}</h1>
            <SupplierStatusBadge status={supplier.status} />
            <CategoryPill category={supplier.categoryName} />
          </div>
          <p className="mt-1 text-xs text-ink-muted">{supplier.legalBusinessName} {supplier.registrationNumber ? `• Reg: ${supplier.registrationNumber}` : ""}</p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={supplier.status} onChange={(e) => updateStatus(e.target.value)} className="w-40 rounded-full text-xs">
            {SUPPLIER_STATUSES.map((st) => (
              <option key={st} value={st}>{st.replace("_", " ")}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Company Info + Contacts */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle space-y-3">
            <h2 className="text-sm font-semibold text-ink">Company Information</h2>
            <p className="text-xs leading-relaxed text-ink-muted">{supplier.description || "No description provided."}</p>
            <div className="space-y-2 border-t border-line pt-3 text-xs text-ink">
              <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-ink-subtle" /> {supplier.email}</p>
              <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-ink-subtle" /> {supplier.phone || "—"}</p>
              <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-ink-subtle" /> {supplier.address || supplier.country}</p>
              {supplier.website && (
                <p className="flex items-center gap-2"><Globe className="h-3.5 w-3.5 text-ink-subtle" /> {supplier.website}</p>
              )}
              {supplier.taxReference && (
                <p className="text-[11px] text-ink-muted">Tax Reference: <span className="font-medium text-ink">{supplier.taxReference}</span></p>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle space-y-3">
            <h2 className="text-sm font-semibold text-ink">Contacts</h2>
            {supplier.contacts.map((c, idx) => (
              <div key={idx} className="rounded-xl border border-line bg-canvas/50 p-3 text-xs">
                <p className="font-semibold text-ink">{c.name}</p>
                <p className="text-[11px] text-ink-muted">{c.role}</p>
                <p className="mt-1 text-[11px] text-ink-muted">{c.email} • {c.phone}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Documents, Approvals, Notes, Activity */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-ink">Documents ({documents.length})</h2>
              <Link href="/app/documents" className="text-xs font-medium text-brand hover:underline">Manage in Vault →</Link>
            </div>
            <div className="space-y-2.5">
              {documents.map((doc) => (
                <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line p-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-canvas text-brand">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{doc.name}</p>
                      <p className="text-[11px] text-ink-muted">
                        {DOCUMENT_CATEGORY_LABELS[doc.category]} • v{doc.version} • Exp: {formatDate(doc.expirationDate)}
                      </p>
                    </div>
                  </div>
                  <DocumentStatusBadge status={doc.status} />
                </div>
              ))}
              {documents.length === 0 && <p className="text-xs text-ink-muted">No documents attached yet.</p>}
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle">
            <h2 className="text-sm font-semibold text-ink mb-3">Approval History</h2>
            <div className="space-y-2.5">
              {approvals.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line p-3.5">
                  <div>
                    <p className="text-xs font-semibold text-ink">{a.title}</p>
                    <p className="text-[11px] text-ink-muted">Requested by {a.requestedByName} • {formatDate(a.createdAt)}</p>
                  </div>
                  <ApprovalStatusBadge status={a.status} />
                </div>
              ))}
              {approvals.length === 0 && <p className="text-xs text-ink-muted">No approval requests yet.</p>}
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle space-y-4">
            <h2 className="text-sm font-semibold text-ink">Internal Notes</h2>
            <form onSubmit={addNote} className="flex flex-col sm:flex-row gap-2">
              <Textarea rows={2} value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Add an internal procurement or compliance note..." className="flex-1" />
              <Button type="submit" size="sm" className="self-end">
                <Plus className="h-3.5 w-3.5" /> Add Note
              </Button>
            </form>
            <div className="space-y-2">
              {supplier.notes.map((n) => (
                <div key={n.id} className="rounded-xl bg-canvas p-3 text-xs">
                  <div className="flex justify-between text-[11px] text-ink-muted mb-1">
                    <strong className="text-ink">{n.authorName}</strong>
                    <span>{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="text-ink leading-relaxed">{n.content}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle">
            <h2 className="text-sm font-semibold text-ink mb-3">Activity Log</h2>
            <div className="space-y-2">
              {activity.map((log) => (
                <div key={log.id} className="flex justify-between text-xs border-b border-line/60 pb-2 last:border-0">
                  <span className="font-medium text-ink">{log.action.replace(".", " → ")}</span>
                  <span className="text-[11px] text-ink-subtle">{formatDateTime(log.createdAt)}</span>
                </div>
              ))}
              {activity.length === 0 && <p className="text-xs text-ink-muted">No recorded activity yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
