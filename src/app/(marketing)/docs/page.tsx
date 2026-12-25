import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CheckCircle2, FileText, Lock, Mail, Server, Settings, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Guides for getting started, supplier onboarding, document management, approvals, security, and self-hosting.",
};

const SECTIONS = [
  {
    id: "getting-started",
    icon: BookOpen,
    title: "Getting Started",
    content: "Clone the repository, install dependencies with npm install, copy .env.example to .env.local, and run npm run dev. Without Supabase keys configured, VendorFlow automatically launches a clearly labeled local Demo Mode so you can explore every workflow right away.",
  },
  {
    id: "account-setup",
    icon: Users,
    title: "Account & Supabase Setup",
    content: "Create a Supabase project and run the three SQL migrations inside supabase/migrations/ in order, followed by supabase/seed.sql. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, and MASTER_ADMIN_EMAIL to your environment.",
  },
  {
    id: "adding-suppliers",
    icon: FileText,
    title: "Adding & Managing Suppliers",
    content: "Use Suppliers → + Add Supplier for direct entry, or switch between Table and Grid views, filter by status or category, add internal notes, archive obsolete vendors, and download formula-safe CSV exports.",
  },
  {
    id: "onboarding",
    icon: CheckCircle2,
    title: "Supplier Onboarding Portal",
    content: "Navigate to Onboarding → Create Invitation. VendorFlow generates a CSPRNG token, stores only its SHA-256 hash, and builds a mobile-friendly /portal/[token] link where suppliers can save drafts and submit files.",
  },
  {
    id: "documents",
    icon: Server,
    title: "Document Management & Expiry",
    content: "Files live in a private Supabase Storage bucket (supplier-documents) scoped by organization ID. Access goes through server-side signed URLs. Configure a daily cron job calling POST /api/cron/expiry-check with Authorization: Bearer $CRON_SECRET for deduplicated 30/14/7/0-day alerts.",
  },
  {
    id: "approvals",
    icon: Settings,
    title: "Approval Workflows",
    content: "Create approval requests for new suppliers, document verification, profile changes, or reactivation. Organizations can enable self-approval blocking so requesters cannot approve their own submissions.",
  },
  {
    id: "notifications",
    icon: Mail,
    title: "Notifications & Resend Email",
    content: "In-app notifications always work out of the box. Add RESEND_API_KEY and RESEND_FROM_EMAIL to activate transactional email delivery for onboarding invitations, expiry warnings, and contact form routing.",
  },
  {
    id: "administration",
    icon: Lock,
    title: "Master Administration & Security",
    content: "The /master-admin panel is strictly gated server-side by matching the authenticated user's email against MASTER_ADMIN_EMAIL. It exposes aggregate product analytics, feature flags, user account management, and audit logs—never unrestricted access to tenant documents.",
  },
  {
    id: "security",
    icon: Lock,
    title: "Encryption, Hardening & Security Glitch Finders",
    content: "VendorFlow protects data with HTTPS/HSTS in transit, AES-256-GCM authenticated encryption for sensitive supplier fields and onboarding drafts at rest (keyed by VENDORFLOW_ENCRYPTION_KEY), optional browser-side Web Crypto E2EE (PBKDF2-SHA256 + AES-256-GCM) for files, CSP/COOP/CORP headers, CSRF origin validation, RLS tenant isolation, hashed tokens, and signed URLs. Responsible disclosure note: VendorFlow is free and open source—we do not offer financial rewards, but we proudly list verified researchers' profiles in the Security Glitch Finders section of SECURITY.md on our GitHub repository.",
  },
];

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="lg:col-span-3">
          <div className="sticky top-24 rounded-2xl border border-line bg-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Documentation</p>
            <nav className="mt-4 space-y-1.5 text-sm">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-canvas hover:text-ink transition-colors"
                >
                  {s.title}
                </a>
              ))}
            </nav>
            <div className="mt-5 border-t border-line pt-4">
              <Link href="/contact" className="text-xs font-semibold text-brand hover:underline">
                Need help? Contact us →
              </Link>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Guides &amp; Reference</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-navy">VendorFlow Documentation</h1>
            <p className="mt-3 text-base text-ink-muted">
              Everything you need to run, configure, self-host, and secure VendorFlow.
            </p>
          </div>

          {SECTIONS.map((s) => {
            const Icon = s.icon;
            return (
              <section key={s.id} id={s.id} className="scroll-mt-24 rounded-2xl border border-line bg-surface p-6 shadow-subtle">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <h2 className="text-lg font-semibold text-ink">{s.title}</h2>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{s.content}</p>
              </section>
            );
          })}

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs leading-relaxed text-amber-900">
            <strong>Compliance note:</strong> VendorFlow implements strong technical controls (RLS,
            tenant isolation, RBAC, private storage, signed URLs, privacy-conscious analytics, and
            audit logging). Organizations deploying VendorFlow in regulated jurisdictions remain
            responsible for their own legal reviews, DPAs, backup policies, and GDPR/security
            certifications.
          </div>
        </div>
      </div>
    </div>
  );
}
