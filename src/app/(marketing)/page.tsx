import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  Code2,
  FileCheck2,
  HardHat,
  Laptop,
  Lock,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wrench,
  FileSpreadsheet,
  AlertTriangle,
  Clock,
  Briefcase,
} from "lucide-react";
import { FadeIn } from "@/components/motion/MotionPrimitives";
import { InteractiveProductPreview } from "@/components/marketing/InteractiveProductPreview";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { BuyMeACoffee } from "@/components/brand/BuyMeACoffee";
import { GITHUB_REPO_URL } from "@/lib/constants";

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div className="absolute inset-0 bg-subtle-grid opacity-55 pointer-events-none" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <FadeIn className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink-muted shadow-subtle">
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              <span>Free &amp; Open-Source Supplier Operations Platform</span>
            </div>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-navy sm:text-5xl lg:text-6xl leading-[1.08]">
              Supplier management, without the operational chaos.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-ink-muted">
              Bring supplier onboarding, documents, approvals and compliance tracking together in
              one simple workspace. Built for businesses that want clarity without enterprise
              complexity.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/signup"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-navy px-7 py-3 text-sm font-semibold text-white shadow-card transition-all hover:bg-navy-600"
              >
                Get Started – It's Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/features"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-line bg-surface px-7 py-3 text-sm font-semibold text-ink transition-colors hover:bg-canvas"
              >
                Explore Features
              </Link>
              <Link
                href="/app"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-full px-5 py-3 text-sm font-medium text-brand hover:bg-brand-50 transition-colors"
              >
                Try Live Demo Workspace →
              </Link>
            </div>
          </FadeIn>

          {/* Interactive animated product preview */}
          <FadeIn delay={0.14} className="mt-14">
            <InteractiveProductPreview />
          </FadeIn>
        </div>
      </section>

      {/* Business Problems Solved */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <FadeIn className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">Why teams switch</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy">
            Stop chasing suppliers across spreadsheets and inbox threads.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-ink-muted">
            Most small and mid-sized operations teams outgrow manual tracking long before they
            want a six-figure procurement suite.
          </p>
        </FadeIn>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: FileSpreadsheet,
              title: "Scattered vendor records",
              desc: "Contact details live in spreadsheets, tax forms sit in email attachments, and nobody knows which version is current.",
            },
            {
              icon: AlertTriangle,
              title: "Surprise document expirations",
              desc: "Lapsed insurance certificates and outdated licenses only get noticed during an audit—or worse, after an incident.",
            },
            {
              icon: Clock,
              title: "Unstructured approvals",
              desc: "Without a clear reviewer trail, teams either bypass checks or lose days waiting for someone to sign off.",
            },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <FadeIn key={item.title} delay={i * 0.06} className="rounded-2xl border border-line bg-surface p-6 shadow-subtle">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
              </FadeIn>
            );
          })}
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="border-y border-line bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">Core capabilities</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy">
              Everything you need to run supplier operations cleanly.
            </h2>
          </FadeIn>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Building2, title: "Supplier Directory", desc: "Searchable table and grid views with statuses, categories, notes, bulk actions, and safe CSV export." },
              { icon: Users, title: "Self-Service Onboarding", desc: "Send secure invitation links to a mobile-ready portal where suppliers save drafts and submit compliance files." },
              { icon: FileCheck2, title: "Document Vault", desc: "Versioned compliance documents stored in private buckets with signed URL access and clear verification states." },
              { icon: BellRing, title: "Expiry Monitoring", desc: "Automated 30, 14, 7, and 0-day reminders with deduplication so your team stays ahead of renewals." },
              { icon: CheckCircle2, title: "Approval Workflows", desc: "Assign reviewers, approve, reject, or request corrections with self-approval safeguards and full history." },
              { icon: ShieldCheck, title: "Reports & Audit Trail", desc: "Organization-scoped compliance, expiration, and approval analytics with print-friendly views and CSV downloads." },
            ].map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <FadeIn key={cap.title} delay={idx * 0.05} className="card-interactive p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-ink">{cap.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{cap.desc}</p>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* How VendorFlow Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <FadeIn className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">How it works</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy">
            From first invite to ongoing compliance in four steps.
          </h2>
        </FadeIn>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { step: "01", title: "Invite supplier", desc: "Choose required documents and send a hashed, expiring onboarding link." },
            { step: "02", title: "Collect details", desc: "Suppliers complete registration and attach certificates from desktop or mobile." },
            { step: "03", title: "Review & approve", desc: "Assigned reviewers verify records, request corrections, or approve with comments." },
            { step: "04", title: "Monitor renewals", desc: "Track expiration timelines automatically and act before documents lapse." },
          ].map((item, i) => (
            <FadeIn key={item.step} delay={i * 0.06} className="rounded-2xl border border-line bg-surface p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
                {item.step}
              </span>
              <h3 className="mt-4 text-base font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* Industry Use Cases */}
      <section className="border-y border-line bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">Solutions</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy">Built for real operational teams</h2>
            </div>
            <Link href="/solutions" className="text-sm font-semibold text-brand hover:underline">
              Explore all industries →
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: Wrench, name: "Manufacturing", desc: "Track ISO certifications, raw-material suppliers, and annual quality audits." },
              { icon: HardHat, name: "Construction", desc: "Manage subcontractor insurance COIs, licenses, and safety documentation." },
              { icon: Truck, name: "Logistics", desc: "Keep regional carriers, freight brokers, and fleet vendors continuously verified." },
              { icon: Briefcase, name: "Professional Services", desc: "Standardize contracts, tax forms, and onboarding for agencies and consultants." },
              { icon: Laptop, name: "IT Companies", desc: "Track SaaS sub-processors, security questionnaires, and renewal dates." },
              { icon: Building2, name: "Small & Medium Businesses", desc: "Replace messy spreadsheets with one shared source of truth for vendors." },
            ].map((ind) => {
              const Icon = ind.icon;
              return (
                <Link
                  key={ind.name}
                  href="/solutions"
                  className="group rounded-2xl border border-line bg-canvas/50 p-5 transition-all hover:bg-surface hover:border-line-strong hover:shadow-card"
                >
                  <Icon className="h-5 w-5 text-navy group-hover:text-brand transition-colors" />
                  <h3 className="mt-3 text-sm font-semibold text-ink">{ind.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{ind.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Security & Open Source */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <FadeIn className="rounded-2xl border border-line bg-navy p-8 text-white">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
              <Lock className="h-5 w-5 text-teal-300" />
            </div>
            <h3 className="mt-5 text-2xl font-bold tracking-tight">Security designed into the foundation.</h3>
            <p className="mt-3 text-sm leading-relaxed text-navy-100">
              Organization-level Row Level Security, hashed invitation tokens, private storage
              buckets, short-lived signed URLs, role-based access control, and formula-safe CSV
              exports come built in.
            </p>
            <ul className="mt-5 space-y-2 text-xs text-navy-100">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-300" /> Strict multi-tenant isolation across every table</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-300" /> No unrestricted master-admin access to private org files</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-teal-300" /> Complete audit logging for sensitive actions</li>
            </ul>
          </FadeIn>

          <FadeIn delay={0.08} className="rounded-2xl border border-line bg-surface p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand">
                <Code2 className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-2xl font-bold tracking-tight text-navy">Free &amp; open source, for everyone.</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                VendorFlow is MIT-licensed with no artificial feature limits and no mandatory
                subscription. Self-host it with Supabase and Vercel or request custom features for
                your team.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-white hover:bg-navy-600 transition-colors"
              >
                View on GitHub
              </a>
              <Link
                href="/docs"
                className="rounded-full border border-line bg-canvas px-5 py-2.5 text-xs font-semibold text-ink hover:bg-slate-100 transition-colors"
              >
                Self-Hosting Docs
              </Link>
            </div>
          </FadeIn>
        </div>

        {/* Buy Me a Coffee Support Section */}
        <BuyMeACoffee variant="card" />
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">FAQ</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy">Frequently asked questions</h2>
        </div>
        <FaqAccordion />
      </section>

      {/* Final CTA */}
      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            Take control of your supplier operations today.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-ink-muted">
            Every supplier. Every document. Every decision. One place. Free forever for teams of
            every size.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/signup"
              className="rounded-full bg-navy px-8 py-3 text-sm font-semibold text-white shadow-card hover:bg-navy-600 transition-colors"
            >
              Get Started – It's Free
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-line bg-canvas px-8 py-3 text-sm font-semibold text-ink hover:bg-slate-100 transition-colors"
            >
              Request Customization
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
