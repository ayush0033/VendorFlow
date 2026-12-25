export const APP_NAME = "VendorFlow";
export const APP_TAGLINE = "Every supplier. Every document. Every decision. One place.";
export const APP_ALT_TAGLINE = "Simplify supplier operations. Take control of your business.";
export const APP_DESCRIPTION =
  "VendorFlow is a modern open-source supplier management platform that helps businesses onboard suppliers, collect documents, track expiration, automate approvals and maintain complete visibility into supplier operations.";

export const CONTACT_EMAIL = "gelotayush@gmail.com";
export const BUY_ME_A_COFFEE_URL = "https://buymeacoffee.com/gelotayushf";
export const GITHUB_REPO_URL = "https://github.com/ayush0033/VendorFlow";

export const APP_ROLES = [
  "master_admin",
  "org_owner",
  "org_admin",
  "procurement_manager",
  "employee",
  "supplier",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  master_admin: "Master Administrator",
  org_owner: "Organization Owner",
  org_admin: "Organization Administrator",
  procurement_manager: "Procurement Manager",
  employee: "Employee",
  supplier: "Supplier",
};

export const SUPPLIER_STATUSES = [
  "draft",
  "invited",
  "submitted",
  "under_review",
  "approved",
  "rejected",
  "suspended",
  "archived",
] as const;

export type SupplierStatus = (typeof SUPPLIER_STATUSES)[number];

export const SUPPLIER_STATUS_META: Record<
  SupplierStatus,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  draft: {
    label: "Draft",
    color: "text-slate-700",
    bg: "bg-slate-100",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
  invited: {
    label: "Invited",
    color: "text-brand-700",
    bg: "bg-brand-50",
    border: "border-brand-200",
    dot: "bg-brand-500",
  },
  submitted: {
    label: "Submitted",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  under_review: {
    label: "Under Review",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  approved: {
    label: "Approved",
    color: "text-teal-700",
    bg: "bg-teal-50",
    border: "border-teal-200",
    dot: "bg-teal-500",
  },
  rejected: {
    label: "Rejected",
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
  suspended: {
    label: "Suspended",
    color: "text-orange-700",
    bg: "bg-orange-50",
    border: "border-orange-200",
    dot: "bg-orange-500",
  },
  archived: {
    label: "Archived",
    color: "text-ink-muted",
    bg: "bg-slate-100",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
};

export const DOCUMENT_CATEGORIES = [
  "business_registration",
  "tax_documentation",
  "insurance_certificate",
  "contract",
  "license",
  "certification",
  "other",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  business_registration: "Business Registration",
  tax_documentation: "Tax Documentation",
  insurance_certificate: "Insurance Certificate",
  contract: "Contract",
  license: "Business License",
  certification: "Certification",
  other: "Other",
};

export const DOCUMENT_STATUSES = [
  "valid",
  "expiring_soon",
  "expired",
  "pending_review",
  "rejected",
  "missing",
] as const;

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const DOCUMENT_STATUS_META: Record<
  DocumentStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  valid: {
    label: "Valid",
    color: "text-teal-700",
    bg: "bg-teal-50",
    border: "border-teal-200",
  },
  expiring_soon: {
    label: "Expiring Soon",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
  },
  expired: {
    label: "Expired",
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
  },
  pending_review: {
    label: "Pending Review",
    color: "text-brand-700",
    bg: "bg-brand-50",
    border: "border-brand-200",
  },
  rejected: {
    label: "Rejected",
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
  },
  missing: {
    label: "Missing",
    color: "text-slate-700",
    bg: "bg-slate-100",
    border: "border-slate-200",
  },
};

export const APPROVAL_TYPES = [
  "new_supplier",
  "document_approval",
  "profile_change",
  "supplier_reactivation",
] as const;

export type ApprovalType = (typeof APPROVAL_TYPES)[number];

export const APPROVAL_TYPE_LABELS: Record<ApprovalType, string> = {
  new_supplier: "New Supplier Approval",
  document_approval: "Document Approval",
  profile_change: "Profile Change",
  supplier_reactivation: "Supplier Reactivation",
};

export const APPROVAL_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "changes_requested",
] as const;

export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const EXPIRY_REMINDER_DAYS = [30, 14, 7, 0] as const;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const DEMO_BANNER_NOTICE =
  "Demo Mode — Showing clearly labeled fictional sample data stored locally. Connect Supabase in .env.local for live multi-tenant authentication, database, and private storage.";
