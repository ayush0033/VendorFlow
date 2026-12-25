"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  LayoutGrid,
  List,
  Lock,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { DocumentStatusBadge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_STATUSES,
} from "@/lib/constants";
import { daysUntil, formatBytes, formatDate } from "@/lib/utils";
import type { Supplier, SupplierDocument } from "@/lib/types/domain";

export default function DocumentsPage() {
  const { toast } = useToast();
  const [documents, setDocuments] = useState<SupplierDocument[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [view, setView] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [checkingExpiry, setCheckingExpiry] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ doc: SupplierDocument; info: string } | null>(null);

  const [form, setForm] = useState({
    supplierId: "",
    name: "",
    category: "insurance_certificate",
    fileName: "compliance-document.pdf",
    expirationDate: "",
    notes: "",
  });

  const load = async () => {
    const qs = new URLSearchParams();
    if (statusFilter !== "all") qs.set("status", statusFilter);
    const [dRes, sRes] = await Promise.all([
      fetch(`/api/documents?${qs.toString()}`),
      fetch("/api/suppliers"),
    ]);
    const dData = await dRes.json();
    const sData = await sRes.json();
    setDocuments(dData.documents ?? []);
    setSuppliers(sData.suppliers ?? []);
    if (!form.supplierId && sData.suppliers?.[0]?.id) {
      setForm((prev) => ({ ...prev, supplierId: sData.suppliers[0].id }));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: "Upload failed", description: data.error });
      return;
    }
    toast({ type: "success", title: "Document recorded in vault" });
    setUploadOpen(false);
    setForm((prev) => ({ ...prev, name: "", expirationDate: "", notes: "" }));
    await load();
  };

  const verifyDoc = async (id: string, status: "valid" | "rejected") => {
    const res = await fetch("/api/documents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      toast({ type: "success", title: status === "valid" ? "Document verified" : "Document rejected" });
      await load();
    }
  };

  const openSignedUrl = async (doc: SupplierDocument) => {
    const res = await fetch(`/api/documents/${doc.id}/signed-url`);
    const data = await res.json();
    if (data.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } else {
      setPreviewDoc({
        doc,
        info: data.demoNotice ?? "Private bucket signed URL is generated server-side once Supabase Storage is configured.",
      });
    }
  };

  const runExpiryCheck = async () => {
    setCheckingExpiry(true);
    try {
      const res = await fetch("/api/cron/expiry-check", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        toast({
          type: "success",
          title: "Expiry monitor completed",
          description: `${data.remindersCreated} new deduplicated alert(s) created.`,
        });
        await load();
      }
    } finally {
      setCheckingExpiry(false);
    }
  };

  const filtered = documents.filter((d) =>
    `${d.name} ${d.supplierName} ${d.fileName}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">
            Document Vault
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Private supplier compliance files with version tracking, verification, and expiry alerts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={runExpiryCheck} disabled={checkingExpiry}>
            <RefreshCw className={`h-3.5 w-3.5 ${checkingExpiry ? "animate-spin" : ""}`} />
            Run Expiry Check
          </Button>
          <Button size="sm" onClick={() => setUploadOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Document
          </Button>
        </div>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search document or supplier..."
                className="w-full rounded-full border border-line bg-canvas pl-9 pr-4 py-2 text-xs outline-none focus:border-brand/50"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink"
            >
              <option value="all">All statuses</option>
              {DOCUMENT_STATUSES.map((st) => (
                <option key={st} value={st}>{st.replace("_", " ")}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-line bg-canvas p-1">
            <button onClick={() => setView("cards")} className={`rounded-full p-1.5 ${view === "cards" ? "bg-navy text-white" : "text-ink-muted"}`} aria-label="Card preview grid">
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setView("table")} className={`rounded-full p-1.5 ${view === "table" ? "bg-navy text-white" : "text-ink-muted"}`} aria-label="Table view">
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {view === "cards" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((doc) => {
              const days = daysUntil(doc.expirationDate);
              const needsUpdate = doc.status === "expired" || doc.status === "expiring_soon" || doc.status === "rejected";
              return (
                <div
                  key={doc.id}
                  className="group flex flex-col rounded-2xl border border-line bg-canvas/40 p-3.5 transition-all hover:bg-surface hover:shadow-card"
                >
                  <button
                    onClick={() => openSignedUrl(doc)}
                    className="relative h-28 w-full rounded-xl border border-line bg-surface p-3 text-left overflow-hidden"
                  >
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-2/3 rounded bg-slate-200" />
                      <div className="h-1 w-full rounded bg-slate-100" />
                      <div className="h-1 w-5/6 rounded bg-slate-100" />
                      <div className="h-1 w-4/5 rounded bg-slate-100" />
                      <div className="h-1 w-3/5 rounded bg-slate-100" />
                      <div className="h-1 w-1/2 rounded bg-slate-100" />
                    </div>
                    {needsUpdate && (
                      <span className="absolute left-2.5 top-2.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                        Need update
                      </span>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-navy/5 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="rounded-full bg-navy px-4 py-1.5 text-xs font-semibold text-white shadow-card">
                        View
                      </span>
                    </div>
                  </button>

                  <div className="mt-3 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">{doc.supplierName}</p>
                    <p className="truncate text-[11px] text-ink-muted">{doc.name}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <DocumentStatusBadge status={doc.status} />
                      <span className="text-[10px] text-ink-subtle">v{doc.version}</span>
                    </div>
                    <p className="mt-1.5 text-[10px] text-ink-subtle">
                      {doc.expirationDate
                        ? days !== null && days < 0
                          ? `Expired ${Math.abs(days)}d ago`
                          : `Expires ${formatDate(doc.expirationDate)}`
                        : "No expiry date"}
                    </p>
                  </div>

                  {doc.status === "pending_review" && (
                    <div className="mt-3 flex items-center gap-1.5 border-t border-line pt-2.5">
                      <button
                        onClick={() => verifyDoc(doc.id, "valid")}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-teal-50 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-100"
                      >
                        <Check className="h-3 w-3" /> Verify
                      </button>
                      <button
                        onClick={() => verifyDoc(doc.id, "rejected")}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-full bg-rose-50 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <X className="h-3 w-3" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                  <th className="pb-3 pr-3">Document</th>
                  <th className="pb-3 pr-3">Supplier</th>
                  <th className="pb-3 pr-3">Category</th>
                  <th className="pb-3 pr-3">Expires</th>
                  <th className="pb-3 pr-3">Status</th>
                  <th className="pb-3 pr-3">Size</th>
                  <th className="pb-3 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-canvas/50">
                    <td className="py-3 pr-3 font-medium text-ink">{doc.name}</td>
                    <td className="py-3 pr-3 text-ink-muted">{doc.supplierName}</td>
                    <td className="py-3 pr-3 text-ink-muted">{DOCUMENT_CATEGORY_LABELS[doc.category]}</td>
                    <td className="py-3 pr-3 text-ink-muted">{formatDate(doc.expirationDate)}</td>
                    <td className="py-3 pr-3"><DocumentStatusBadge status={doc.status} /></td>
                    <td className="py-3 pr-3 text-ink-subtle">{formatBytes(doc.fileSize)}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => openSignedUrl(doc)}
                        className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[11px] font-medium text-navy hover:bg-canvas"
                      >
                        <Lock className="h-3 w-3" /> Signed URL
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Document Modal */}
      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Add Supplier Document" size="md">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <Label>Supplier *</Label>
            <Select required value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.companyName}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Document Name *</Label>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="2027 General Liability COI" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{DOCUMENT_CATEGORY_LABELS[c]}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Expiration Date</Label>
              <Input type="date" value={form.expirationDate} onChange={(e) => setForm({ ...form, expirationDate: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>File</Label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setForm({ ...form, fileName: f.name });
              }}
              className="w-full text-xs text-ink-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button type="submit">Save Document</Button>
          </div>
        </form>
      </Modal>

      {/* Signed URL Info Modal (Demo Mode) */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.doc.name ?? "Document Vault"}
        size="sm"
      >
        <div className="space-y-3 text-xs text-ink-muted">
          <div className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-brand-900">
            {previewDoc?.info}
          </div>
          <p><strong className="text-ink">Storage path:</strong> <code className="text-[11px]">{previewDoc?.doc.storagePath}</code></p>
          <p><strong className="text-ink">File:</strong> {previewDoc?.doc.fileName}</p>
          <p><strong className="text-ink">Supplier:</strong> {previewDoc?.doc.supplierName}</p>
        </div>
      </Modal>
    </PageTransition>
  );
}
