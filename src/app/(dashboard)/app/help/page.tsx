import React from "react";
import Link from "next/link";
import { BookOpen, Github, Mail, ShieldCheck } from "lucide-react";
import { BuyMeACoffee } from "@/components/brand/BuyMeACoffee";
import { CONTACT_EMAIL, GITHUB_REPO_URL } from "@/lib/constants";

export default function HelpPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Help &amp; Support</h1>
        <p className="mt-1 text-sm text-ink-muted">Documentation, open-source resources, custom development inquiries, and community support.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/docs" className="rounded-2xl border border-line bg-surface p-5 hover:shadow-card transition-shadow">
          <BookOpen className="h-5 w-5 text-brand" />
          <h2 className="mt-3 text-sm font-semibold text-ink">Documentation</h2>
          <p className="mt-1 text-xs text-ink-muted">Setup guides, Supabase migrations, RBAC, and expiry reminders.</p>
        </Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="rounded-2xl border border-line bg-surface p-5 hover:shadow-card transition-shadow">
          <Mail className="h-5 w-5 text-teal-600" />
          <h2 className="mt-3 text-sm font-semibold text-ink">Email Maintainer</h2>
          <p className="mt-1 text-xs text-ink-muted">{CONTACT_EMAIL}</p>
        </a>
        <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-line bg-surface p-5 hover:shadow-card transition-shadow">
          <Github className="h-5 w-5 text-navy" />
          <h2 className="mt-3 text-sm font-semibold text-ink">GitHub Repository</h2>
          <p className="mt-1 text-xs text-ink-muted">Report bugs, submit pull requests, or self-host VendorFlow.</p>
        </a>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-5 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600 mt-0.5" />
        <p className="text-xs leading-relaxed text-ink-muted">
          <strong className="text-ink">Need custom functionality?</strong> Reach out via the{" "}
          <Link href="/contact?category=customization" className="text-brand font-medium hover:underline">Contact page</Link>{" "}
          for custom ERP integrations, dashboards, or specialized compliance workflows.
        </p>
      </div>

      <BuyMeACoffee variant="card" />
    </div>
  );
}
