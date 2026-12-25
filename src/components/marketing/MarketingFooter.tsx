import React from "react";
import Link from "next/link";
import { Github, Mail, ShieldCheck } from "lucide-react";
import { VendorFlowLogo } from "@/components/brand/VendorFlowLogo";
import { BuyMeACoffee } from "@/components/brand/BuyMeACoffee";
import { APP_TAGLINE, CONTACT_EMAIL, GITHUB_REPO_URL } from "@/lib/constants";

export function MarketingFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <VendorFlowLogo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              {APP_TAGLINE} Free, open-source supplier operations software built for clarity without
              enterprise complexity.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <BuyMeACoffee variant="compact" />
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-slate-100 transition-colors"
              >
                <Github className="h-3.5 w-3.5" />
                Open Source (MIT)
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">Product</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li><Link href="/features" className="hover:text-ink transition-colors">Features</Link></li>
              <li><Link href="/solutions" className="hover:text-ink transition-colors">Solutions</Link></li>
              <li><Link href="/pricing" className="hover:text-ink transition-colors">Pricing (Free)</Link></li>
              <li><Link href="/app" className="hover:text-ink transition-colors">Open Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">Resources</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li><Link href="/docs" className="hover:text-ink transition-colors">Documentation</Link></li>
              <li><Link href="/about" className="hover:text-ink transition-colors">About & Mission</Link></li>
              <li><Link href="/contact" className="hover:text-ink transition-colors">Contact & Requests</Link></li>
              <li><Link href="/portal/demo-clearline-invite" className="hover:text-ink transition-colors">Supplier Portal Preview</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">Connect</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center gap-1.5 hover:text-ink transition-colors">
                  <Mail className="h-3.5 w-3.5" />
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-ink transition-colors">
                  GitHub Repository
                </a>
              </li>
              <li className="inline-flex items-center gap-1.5 text-xs text-teal-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Tenant-isolated architecture
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-line pt-6 text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} VendorFlow. Released under the MIT License.</p>
          <p>Made for independent procurement and operations teams worldwide.</p>
        </div>
      </div>
    </footer>
  );
}
