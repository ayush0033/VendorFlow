import type {
  AppRole,
  ApprovalStatus,
  ApprovalType,
  DocumentCategory,
  DocumentStatus,
  SupplierStatus,
} from "../constants";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  country: string;
  website: string | null;
  description: string | null;
  requireDualApproval: boolean;
  blockSelfApproval: boolean;
  expiryReminderDays: number[];
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  isMasterAdmin: boolean;
  status: "active" | "suspended";
  emailVerified: boolean;
  lastActiveAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  email: string;
  fullName: string;
  role: Exclude<AppRole, "master_admin">;
  status: "active" | "invited" | "suspended";
  invitedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierCategory {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
}

export interface SupplierContact {
  name: string;
  role: string;
  email: string;
  phone: string;
  isPrimary?: boolean;
}

export interface SupplierNote {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  organizationId: string;
  name: string;
  companyName: string;
  legalBusinessName: string;
  registrationNumber: string | null;
  taxReference: string | null;
  email: string;
  phone: string;
  website: string | null;
  country: string;
  address: string;
  categoryId: string | null;
  categoryName: string;
  status: SupplierStatus;
  description: string;
  contacts: SupplierContact[];
  notes: SupplierNote[];
  isArchived: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierInvitation {
  id: string;
  organizationId: string;
  supplierId: string | null;
  email: string;
  companyName: string;
  tokenHash: string;
  /** Only returned once upon creation in demo or email dispatch; never exposed in list endpoints */
  previewToken?: string;
  requiredDocuments: DocumentCategory[];
  status: "pending" | "in_progress" | "submitted" | "approved" | "rejected" | "expired" | "revoked";
  draftPayload: Record<string, string> | null;
  expiresAt: string;
  sentAt: string;
  submittedAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierDocument {
  id: string;
  organizationId: string;
  supplierId: string;
  supplierName: string;
  name: string;
  category: DocumentCategory;
  fileName: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
  version: number;
  status: DocumentStatus;
  uploadedBy: string;
  expirationDate: string | null;
  lastReminderDaysSent: number[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalEvent {
  id: string;
  approvalId: string;
  actorId: string;
  actorName: string;
  action: "created" | "assigned" | "approved" | "rejected" | "changes_requested" | "commented";
  comment: string;
  createdAt: string;
}

export interface ApprovalRequest {
  id: string;
  organizationId: string;
  supplierId: string;
  supplierName: string;
  documentId: string | null;
  documentName: string | null;
  type: ApprovalType;
  title: string;
  description: string;
  status: ApprovalStatus;
  requestedBy: string;
  requestedByName: string;
  assignedReviewerId: string | null;
  assignedReviewerName: string;
  events: ApprovalEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  organizationId: string;
  userId: string | null;
  type:
    | "new_supplier_registration"
    | "supplier_approval_pending"
    | "supplier_approved"
    | "supplier_rejected"
    | "document_expiring"
    | "document_expired"
    | "new_document_uploaded"
    | "team_invitation"
    | "approval_requested";
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  dedupeKey?: string;
  createdAt: string;
}

export interface NotificationPreference {
  organizationId: string;
  userId: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  expiryAlerts: boolean;
  approvalAlerts: boolean;
  onboardingAlerts: boolean;
  teamAlerts: boolean;
}

export interface AuditLog {
  id: string;
  organizationId: string | null;
  actorId: string;
  actorEmail: string;
  scope: "organization" | "master_admin" | "security";
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface ProductAnalyticsEvent {
  id: string;
  sessionId: string;
  userId: string | null;
  eventType:
    | "page_view"
    | "feature_used"
    | "button_click"
    | "signup_completed"
    | "onboarding_started"
    | "onboarding_completed";
  path: string;
  label: string | null;
  deviceCategory: "desktop" | "tablet" | "mobile";
  browserCategory: string;
  referrer: string | null;
  region: string | null;
  durationSeconds: number | null;
  isDemo?: boolean;
  createdAt: string;
}

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  updatedAt: string;
}

export interface ApplicationSettings {
  maintenanceMode: boolean;
  analyticsEnabled: boolean;
  requireAnalyticsConsent: boolean;
  allowPublicSignups: boolean;
  defaultExpiryReminderDays: number[];
  supportEmail: string;
  updatedAt: string;
}

export interface ContactSubmission {
  id: string;
  category: "contact" | "feature_request" | "bug_report" | "customization" | "business_inquiry";
  name: string;
  email: string;
  company: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface VendorFlowDataStore {
  organizations: Organization[];
  users: UserProfile[];
  members: OrganizationMember[];
  categories: SupplierCategory[];
  suppliers: Supplier[];
  invitations: SupplierInvitation[];
  documents: SupplierDocument[];
  approvals: ApprovalRequest[];
  notifications: AppNotification[];
  notificationPreferences: NotificationPreference[];
  auditLogs: AuditLog[];
  analyticsEvents: ProductAnalyticsEvent[];
  featureFlags: FeatureFlag[];
  settings: ApplicationSettings;
  contactSubmissions: ContactSubmission[];
}

export interface SessionContext {
  userId: string;
  email: string;
  fullName: string;
  isMasterAdmin: boolean;
  activeOrganizationId: string;
  role: AppRole;
  isDemo: boolean;
}
