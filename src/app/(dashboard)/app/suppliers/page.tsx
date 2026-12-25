"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Download,
  LayoutGrid,
  List,
  Plus,
  Search,
} from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { CategoryPill, DocumentStatusBadge, SupplierStatusBadge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { SUPPLIER_STATUSES, type DocumentStatus } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { Supplier, SupplierCategory } from "@/lib/types/domain";

interface SupplierRow extends Supplier {
  documentCount?: number;
  documentsSummary?: DocumentStatus;
}

export default function SuppliersPage() {
  const { toast } = useToast();
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [categories, setCategories] = useState<SupplierCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"table" | "grid">("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<SupplierRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    companyName: "",
    email: "",
    phone: "",
    country: "United States",
    categoryId: "",
    categoryName: "Raw Materials",
    status: "draft",
    description: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (categoryFilter !== "all") qs.set("category", categoryFilter);
      const [supRes, catRes] = await Promise.all([
        fetch(`/api/suppliers?${qs.toString()}`),
        fetch("/api/categories"),
      ]);
      const supData = await supRes.json();
      const catData = await catRes.json();
      setSuppliers(supData.suppliers ?? []);
      setCategories(catData.categories ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, categoryFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: "Failed to add supplier", description: data.error });
        return;
      }
      toast({ type: "success", title: "Supplier added", description: data.supplier.companyName });
      setCreateOpen(false);
      setForm({ name: "", companyName: "", email: "", phone: "", country: "United States", categoryId: "", categoryName: "Raw Materials", status: "draft", description: "" });
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    const res = await fetch(`/api/suppliers/${archiveTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "success", title: "Supplier archived", description: archiveTarget.companyName });
      setArchiveTarget(null);
      await loadData();
    } else {
      toast({ type: "error", title: "Unable to archive supplier" });
    }
  };

  const bulkArchive = async () => {
    for (const id of selectedIds) {
      await fetch(`/api/suppliers/${id}`, { method: "DELETE" });
    }
    toast({ type: "success", title: `Archived ${selectedIds.length} supplier(s)` });
    setSelectedIds([]);
    await loadData();
  };

  const displayed = suppliers.filter((s) =>
    search
      ? `${s.name} ${s.companyName} ${s.email} ${s.country} ${s.categoryName}`
          .toLowerCase()
          .includes(search.toLowerCase())
      : true
  );

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Suppliers</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Directory of all suppliers, statuses, compliance health, and quick actions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/suppliers?format=csv"
            download="vendorflow-suppliers.csv"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-ink hover:bg-canvas transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Supplier
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="rounded-3xl border border-line bg-surface p-4 sm:p-5 shadow-subtle space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, email, country..."
                className="w-full rounded-full border border-line bg-canvas pl-9 pr-4 py-2 text-xs outline-none focus:border-brand/50"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink"
            >
              <option value="all">All statuses</option>
              {SUPPLIER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st.replace("_", " ")}
                </option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-line bg-canvas p-1">
            <button
              onClick={() => setView("table")}
              aria-label="Table view"
              className={`rounded-full p-1.5 ${view === "table" ? "bg-navy text-white" : "text-ink-muted"}`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setView("grid")}
              aria-label="Grid view"
              className={`rounded-full p-1.5 ${view === "grid" ? "bg-navy text-white" : "text-ink-muted"}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50 px-4 py-2 text-xs">
            <span className="font-medium text-brand-700">{selectedIds.length} supplier(s) selected</span>
            <Button variant="outline" size="sm" onClick={bulkArchive}>
              <Archive className="h-3.5 w-3.5" /> Archive Selected
            </Button>
          </div>
        )}

        {loading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : displayed.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No suppliers found"
            description="Try clearing filters or add your first supplier to begin tracking documents and approvals."
            action={<Button size="sm" onClick={() => setCreateOpen(true)}>Add Supplier</Button>}
          />
        ) : view === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                  <th className="pb-3 pr-2 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={selectedIds.length === displayed.length && displayed.length > 0}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? displayed.map((s) => s.id) : [])
                      }
                    />
                  </th>
                  <th className="pb-3 pr-3">Company</th>
                  <th className="pb-3 pr-3">Contact</th>
                  <th className="pb-3 pr-3">Category</th>
                  <th className="pb-3 pr-3">Country</th>
                  <th className="pb-3 pr-3">Status</th>
                  <th className="pb-3 pr-3">Documents</th>
                  <th className="pb-3 pr-3">Added</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {displayed.map((s) => (
                  <tr key={s.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-3 pr-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${s.companyName}`}
                        checked={selectedIds.includes(s.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((i) => i !== s.id)
                          )
                        }
                      />
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <Link href={`/app/suppliers/${s.id}`} className="font-semibold text-ink hover:text-brand">
                        {s.companyName}
                      </Link>
                      <p className="text-[11px] text-ink-muted">{s.email}</p>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <p className="text-ink">{s.name}</p>
                      <p className="text-[11px] text-ink-muted">{s.phone}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <CategoryPill category={s.categoryName} />
                    </td>
                    <td className="py-3 pr-3 text-ink-muted whitespace-nowrap">{s.country}</td>
                    <td className="py-3 pr-3">
                      <SupplierStatusBadge status={s.status} />
                    </td>
                    <td className="py-3 pr-3">
                      <DocumentStatusBadge status={s.documentsSummary ?? "missing"} />
                    </td>
                    <td className="py-3 pr-3 text-ink-muted whitespace-nowrap">{formatDate(s.createdAt)}</td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/app/suppliers/${s.id}`}
                          className="rounded-full border border-line px-3 py-1 text-[11px] font-medium text-ink hover:bg-canvas"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => setArchiveTarget(s)}
                          className="rounded-full p-1.5 text-ink-subtle hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Archive ${s.companyName}`}
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayed.map((s) => (
              <Link
                key={s.id}
                href={`/app/suppliers/${s.id}`}
                className="rounded-2xl border border-line bg-canvas/35 p-5 transition-all hover:bg-surface hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <CategoryPill category={s.categoryName} />
                  <SupplierStatusBadge status={s.status} />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-ink">{s.companyName}</h3>
                <p className="text-xs text-ink-muted">{s.name} • {s.country}</p>
                <p className="mt-2 truncate text-[11px] text-ink-subtle">{s.email}</p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Add Supplier Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New Supplier"
        description="Create a supplier profile inside your active organization."
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Company Name *</Label>
              <Input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div>
              <Label>Primary Contact Name *</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Email *</Label>
              <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <Label>Phone *</Label>
              <Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Country *</Label>
              <Input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </div>
            <div>
              <Label>Category</Label>
              <Select
                value={form.categoryId}
                onChange={(e) => {
                  const found = categories.find((c) => c.id === e.target.value);
                  setForm({ ...form, categoryId: e.target.value, categoryName: found?.name ?? "General" });
                }}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {SUPPLIER_STATUSES.map((st) => (
                  <option key={st} value={st}>{st.replace("_", " ")}</option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Create Supplier"}</Button>
          </div>
        </form>
      </Modal>

      {/* Archive Confirmation Modal */}
      <Modal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title="Archive Supplier"
        description="Archived suppliers are hidden from the active directory while preserving compliance and approval history."
        size="sm"
      >
        <p className="text-sm text-ink">
          Are you sure you want to archive <strong>{archiveTarget?.companyName}</strong>?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setArchiveTarget(null)}>Cancel</Button>
          <Button variant="danger" size="sm" onClick={confirmArchive}>Archive Supplier</Button>
        </div>
      </Modal>
    </PageTransition>
  );
}
