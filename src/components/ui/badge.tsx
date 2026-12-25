import React from "react";
import { cn } from "@/lib/utils";
import {
  DOCUMENT_STATUS_META,
  SUPPLIER_STATUS_META,
  type ApprovalStatus,
  type DocumentStatus,
  type SupplierStatus,
} from "@/lib/constants";

export function Badge({
  children,
  className,
  variant = "default",
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "navy" | "brand" | "teal" | "amber" | "rose" | "slate" | "blue" | "purple";
}) {
  const styles: Record<string, string> = {
    default: "bg-slate-100 text-ink border-slate-200",
    navy: "bg-navy text-white border-navy",
    brand: "bg-brand-50 text-brand-700 border-brand-200",
    teal: "bg-teal-50 text-teal-700 border-teal-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
    slate: "bg-slate-100 text-slate-600 border-slate-200",
    blue: "bg-sky-50 text-sky-700 border-sky-200",
    purple: "bg-violet-50 text-violet-700 border-violet-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function SupplierStatusBadge({ status }: { status: SupplierStatus }) {
  const meta = SUPPLIER_STATUS_META[status] ?? SUPPLIER_STATUS_META.draft;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        meta.bg,
        meta.color,
        meta.border
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const meta = DOCUMENT_STATUS_META[status] ?? DOCUMENT_STATUS_META.pending_review;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        meta.bg,
        meta.color,
        meta.border
      )}
    >
      {meta.label}
    </span>
  );
}

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  const map: Record<ApprovalStatus, { label: string; variant: "amber" | "teal" | "rose" | "brand" }> = {
    pending: { label: "Pending", variant: "amber" },
    approved: { label: "Approved", variant: "teal" },
    rejected: { label: "Rejected", variant: "rose" },
    changes_requested: { label: "Changes Requested", variant: "brand" },
  };
  const meta = map[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const PASTEL_ROTATION = [
  "bg-violet-50 text-violet-700 border-violet-200/80",
  "bg-sky-50 text-sky-700 border-sky-200/80",
  "bg-brand-50 text-brand-700 border-brand-200/80",
  "bg-teal-50 text-teal-700 border-teal-200/80",
  "bg-amber-50 text-amber-700 border-amber-200/80",
];

export function CategoryPill({ category }: { category: string }) {
  let hash = 0;
  for (let i = 0; i < category.length; i++) {
    hash = (hash * 31 + category.charCodeAt(i)) % PASTEL_ROTATION.length;
  }
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        PASTEL_ROTATION[Math.abs(hash) % PASTEL_ROTATION.length]
      )}
    >
      {category}
    </span>
  );
}
