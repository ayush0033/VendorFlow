import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Code2, Mail, Sparkles } from "lucide-react";
import { BuyMeACoffee } from "@/components/brand/BuyMeACoffee";
import { CONTACT_EMAIL, GITHUB_REPO_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Pricing — Free Forever",
  description: "VendorFlow is completely free and open source. No subscriptions, no artificial limits.",
};

const INCLUDED = [
  "Supplier management & directory",
  "Self-service supplier onboarding portal",
  "Document vault & versioning",
  "Automated expiry reminders (30/14/7/0 days)",
  "Approval workflows & audit history",
  "Live operations dashboard",
  "Compliance & expiration reports + CSV export",
  "Multi-organization team collaboration",
  "Full MIT open-source access",
  "Community support",
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3.5 py-1 text-xs font-semibold text-teal-700">
          <Sparkles className="h-3.5 w-3.5" />
          Open Source • Zero Paywalls
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-navy sm:text-5xl">
          Powerful supplier management. Free for everyone.
        </h1>
        <p className="mt-4 text-base text-ink-muted leading-relaxed">
          VendorFlow is currently free and open source. We believe every business should have access
          to better supplier operations without expensive enterprise software.
        </p>
      </div>

      {/* Single honest Community card — no fake pricing tiers */}
      <div className="mx-auto mt-12 max-w-xl rounded-3xl border-2 border-navy bg-surface p-8 sm:p-10 shadow-elevated">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-widest text-brand">
            VendorFlow Community
          </span>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-[11px] font-semibold text-teal-700 border border-teal-200">
            All features included
          </span>
        </div>

        <div className="mt-5 flex items-baseline gap-2">
          <span className="text-5xl font-bold tracking-tight text-navy">$0</span>
          <span className="text-sm font-medium text-ink-muted">/ Forever</span>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          No mandatory subscription. No credit card required. No artificial feature restrictions.
        </p>

        <ul className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-line pt-6">
          {INCLUDED.map((item) => (
            <li key={item} className="flex items-start gap-2 text-xs font-medium text-ink">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <Check className="h-3 w-3" />
              </span>
              {item}
            </li>
          ))}
        </ul>

        <Link
          href="/signup"
          className="mt-8 block w-full rounded-full bg-navy py-3 text-center text-sm font-semibold text-white shadow-subtle hover:bg-navy-600 transition-colors"
        >
          Get Started for Free
        </Link>
      </div>

      {/* Custom development section */}
      <div className="mt-10 rounded-3xl border border-line bg-surface p-7 sm:p-9">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-xl font-bold text-navy">Need something more specific?</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Looking for custom integrations, additional workflows, custom dashboards or
              functionality tailored to your business? Let us know what you need.
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink">
              <Mail className="h-3.5 w-3.5 text-brand" />
              Direct contact:{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:underline">
                {CONTACT_EMAIL}
              </a>
            </p>
          </div>
          <Link
            href="/contact?category=customization"
            className="inline-flex shrink-0 items-center justify-center rounded-full border border-navy bg-surface px-6 py-2.5 text-sm font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
          >
            Request Customization
          </Link>
        </div>
      </div>

      {/* Open-source commitment */}
      <div className="mt-8 rounded-2xl border border-line bg-canvas p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <Code2 className="h-5 w-5 shrink-0 text-brand mt-0.5" />
          <div className="text-xs leading-relaxed text-ink-muted">
            <strong className="text-ink">Open-source commitment:</strong> VendorFlow is released
            under the MIT License and has no built-in checkout or subscription billing. If optional
            managed hosting or paid services are ever introduced in the future, they will be clearly
            disclosed in advance.
          </div>
        </div>
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
        >
          Inspect Source
        </a>
      </div>

      <div className="mt-8">
        <BuyMeACoffee variant="card" />
      </div>
    </div>
  );
}
