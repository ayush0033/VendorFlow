import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  BellRing,
  Building2,
  CheckCircle2,
  FileCheck2,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Features",
  description: "Explore every module in VendorFlow: supplier management, onboarding, documents, approvals, notifications, and analytics.",
};

const MODULES = [
  {
    icon: Building2,
    tag: "Directory",
    title: "Supplier Management",
    desc: "Maintain one accurate record for every vendor with contacts, tax references, categories, approval history, internal notes, and archive controls.",
    highlights: ["Table & grid views", "Instant search, sorting & filters", "Bulk actions & formula-safe CSV export", "8 clear supplier lifecycle statuses"],
  },
  {
    icon: Users,
    tag: "Onboarding",
    title: "Self-Service Supplier Portal",
    desc: "Invite suppliers with cryptographically hashed links to a mobile-first registration portal where they can save drafts and submit files securely.",
    highlights: ["CSPRNG token links (SHA-256 stored)", "Required document checklists", "Save draft & resume progress", "Automatic review request creation"],
  },
  {
    icon: FileCheck2,
    tag: "Documents",
    title: "Private Document Vault & Expiry",
    desc: "Centralize registration certificates, tax forms, insurance policies, and contracts with versioning and proactive renewal reminders.",
    highlights: ["Private Supabase Storage buckets", "Short-lived signed URL access", "30 / 14 / 7 / 0-day reminder schedule", "Duplicate alert prevention"],
  },
  {
    icon: CheckCircle2,
    tag: "Governance",
    title: "Approval Workflows",
    desc: "Replace ad-hoc email approvals with structured reviewer assignments, comments, correction requests, and tamper-evident histories.",
    highlights: ["New supplier, document & reactivation flows", "Self-approval restriction policy", "One-click approve, reject, or request changes", "Synchronized supplier & document statuses"],
  },
  {
    icon: BellRing,
    tag: "Notifications",
    title: "In-App & Email Alerts",
    desc: "Keep procurement, finance, and operations aligned through an interactive notification centre backed by optional Resend transactional emails.",
    highlights: ["Unread counters & mark-all-read", "Granular per-category preferences", "Graceful fallback when email isn't configured", "Deduplicated expiry notifications"],
  },
  {
    icon: BarChart3,
    tag: "Visibility",
    title: "Reports & Master Admin Analytics",
    desc: "Generate organization-specific compliance and expiration reports, plus a dedicated first-party analytics console for platform operators.",
    highlights: ["Print-friendly layouts & CSV export", "Supplier status & expiry trend charts", "Privacy-conscious first-party page analytics", "Complete audit trail logging"],
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Platform Modules</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-navy">
          Built for clarity at every step of the supplier lifecycle.
        </h1>
        <p className="mt-4 text-base text-ink-muted leading-relaxed">
          Every VendorFlow module is included in the free, open-source community release—no gated
          workflows, no upgrade popups.
        </p>
      </div>

      <div className="mt-14 space-y-6">
        {MODULES.map((mod, idx) => {
          const Icon = mod.icon;
          return (
            <div
              key={mod.title}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-3xl border border-line bg-surface p-7 sm:p-9 shadow-subtle items-center"
            >
              <div className={idx % 2 === 1 ? "lg:col-span-6 lg:order-2" : "lg:col-span-6"}>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200/70">
                  <Icon className="h-3.5 w-3.5" />
                  {mod.tag}
                </span>
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-navy">{mod.title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{mod.desc}</p>
                <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {mod.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs font-medium text-ink">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-teal-600 mt-0.5" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={idx % 2 === 1 ? "lg:col-span-6 lg:order-1" : "lg:col-span-6"}>
                <div className="rounded-2xl border border-line bg-canvas p-5">
                  <div className="flex items-center justify-between border-b border-line pb-3 mb-4">
                    <span className="text-xs font-semibold text-ink">{mod.title} Preview</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-line px-2.5 py-0.5 text-[10px] font-medium text-teal-700">
                      <Lock className="h-3 w-3" /> Org-Isolated
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {mod.highlights.map((h, i) => (
                      <div key={h} className="flex items-center justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5">
                        <span className="text-xs font-medium text-ink">{h}</span>
                        <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink-muted border border-line">
                          0{i + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-14 rounded-3xl bg-navy p-8 sm:p-10 text-center text-white">
        <h2 className="text-2xl font-bold tracking-tight">See VendorFlow running live</h2>
        <p className="mt-2 text-sm text-navy-100">Explore the interactive demo workspace or create your free organization.</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/app" className="rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-navy hover:bg-navy-50 transition-colors">
            Open Live Dashboard
          </Link>
          <Link href="/signup" className="rounded-full border border-white/25 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors">
            Get Started Free
          </Link>
        </div>
      </div>
    </div>
  );
}
