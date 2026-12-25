import { z } from "zod";
import {
  APPROVAL_TYPES,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUSES,
  SUPPLIER_STATUSES,
} from "../constants";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  organizationName: z.string().trim().min(2, "Organization name is required").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const organizationUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  industry: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  website: z.string().trim().url("Enter a valid URL").or(z.literal("")).optional(),
  description: z.string().trim().max(500).optional(),
  requireDualApproval: z.boolean().optional(),
  blockSelfApproval: z.boolean().optional(),
  expiryReminderDays: z.array(z.number().int().min(0).max(365)).max(6).optional(),
});

export const supplierCreateSchema = z.object({
  name: z.string().trim().min(2, "Supplier contact/display name is required").max(120),
  companyName: z.string().trim().min(2, "Company name is required").max(140),
  legalBusinessName: z.string().trim().max(160).optional(),
  registrationNumber: z.string().trim().max(80).optional(),
  taxReference: z.string().trim().max(80).optional(),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(5, "Phone number is required").max(40),
  website: z.string().trim().url("Enter a valid URL").or(z.literal("")).optional(),
  country: z.string().trim().min(2, "Country is required").max(80),
  address: z.string().trim().max(240).optional(),
  categoryId: z.string().optional().nullable(),
  categoryName: z.string().trim().min(1).max(80).optional(),
  status: z.enum(SUPPLIER_STATUSES).default("draft"),
  description: z.string().trim().max(1000).optional(),
});

export const supplierUpdateSchema = supplierCreateSchema.partial();

export const invitationCreateSchema = z.object({
  email: z.string().trim().email("Enter a valid supplier email"),
  companyName: z.string().trim().min(2, "Company name is required").max(140),
  requiredDocuments: z
    .array(z.enum(DOCUMENT_CATEGORIES))
    .min(1, "Select at least one required document"),
  expiresInDays: z.number().int().min(1).max(60).default(14),
});

export const portalSubmissionSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(140),
  legalBusinessName: z.string().trim().min(2, "Legal business name is required").max(160),
  registrationNumber: z.string().trim().min(2, "Registration number is required").max(80),
  country: z.string().trim().min(2, "Country is required").max(80),
  businessAddress: z.string().trim().min(5, "Business address is required").max(260),
  website: z.string().trim().url("Enter a valid URL").or(z.literal("")).optional(),
  primaryContact: z.string().trim().min(2, "Primary contact name is required").max(100),
  contactEmail: z.string().trim().email("Valid email required"),
  contactPhone: z.string().trim().min(5, "Phone number is required").max(40),
  businessCategory: z.string().trim().min(2, "Business category is required").max(80),
  taxReference: z.string().trim().max(80).optional(),
  description: z.string().trim().min(10, "Provide a brief company description").max(1200),
  documents: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        category: z.enum(DOCUMENT_CATEGORIES),
        fileName: z.string().trim().min(1).max(200),
        expirationDate: z.string().optional().nullable(),
      })
    )
    .optional(),
});

export const documentCreateSchema = z.object({
  supplierId: z.string().min(1, "Select a supplier"),
  name: z.string().trim().min(2, "Document name is required").max(140),
  category: z.enum(DOCUMENT_CATEGORIES),
  fileName: z.string().trim().min(1, "File name is required").max(200),
  mimeType: z.string().trim().default("application/pdf"),
  fileSize: z.number().int().min(0).max(10 * 1024 * 1024).default(0),
  expirationDate: z.string().optional().nullable(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(DOCUMENT_STATUSES).default("pending_review"),
});

export const approvalCreateSchema = z.object({
  supplierId: z.string().min(1, "Select a supplier"),
  documentId: z.string().optional().nullable(),
  type: z.enum(APPROVAL_TYPES),
  title: z.string().trim().min(3, "Title is required").max(160),
  description: z.string().trim().max(800).optional(),
  assignedReviewerId: z.string().optional().nullable(),
  assignedReviewerName: z.string().trim().max(100).optional(),
});

export const approvalDecisionSchema = z.object({
  action: z.enum(["approved", "rejected", "changes_requested", "commented"]),
  comment: z.string().trim().min(1, "Add a note explaining this decision").max(800),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(60),
  description: z.string().trim().max(240).default(""),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#625BFF"),
});

export const teamInviteSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  role: z.enum(["org_admin", "procurement_manager", "employee", "supplier"]),
});

export const contactFormSchema = z.object({
  category: z.enum(["contact", "feature_request", "bug_report", "customization", "business_inquiry"]),
  name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  company: z.string().trim().max(120).optional(),
  subject: z.string().trim().min(3, "Subject is required").max(160),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
});

export const analyticsEventSchema = z.object({
  sessionId: z.string().trim().min(4).max(80),
  eventType: z.enum([
    "page_view",
    "feature_used",
    "button_click",
    "signup_completed",
    "onboarding_started",
    "onboarding_completed",
  ]),
  path: z.string().trim().min(1).max(200),
  label: z.string().trim().max(120).optional().nullable(),
  deviceCategory: z.enum(["desktop", "tablet", "mobile"]).default("desktop"),
  browserCategory: z.string().trim().max(60).default("Unknown"),
  referrer: z.string().trim().max(200).optional().nullable(),
  durationSeconds: z.number().int().min(0).max(86400).optional().nullable(),
});
