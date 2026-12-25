import React from "react";
import type { Metadata } from "next";
import { Code2, Eye, HeartHandshake, Lock, Sparkles } from "lucide-react";
import { BuyMeACoffee } from "@/components/brand/BuyMeACoffee";
import { CONTACT_EMAIL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About",
  description: "Why VendorFlow exists and our mission to make supplier operations software accessible to every business.",
};

const VALUES = [
  { icon: Sparkles, title: "Simplicity", desc: "Clear workflows that operations teams understand in minutes—no consultants required." },
  { icon: Eye, title: "Transparency", desc: "Honest pricing ($0), transparent architecture, and no dark patterns or hidden limits." },
  { icon: Lock, title: "Security", desc: "Tenant isolation, RBAC, private document storage, and audit logs built from day one." },
  { icon: HeartHandshake, title: "Accessibility", desc: "Responsive across desktop, tablet, and mobile so every supplier can participate effortlessly." },
  { icon: Code2, title: "Open source", desc: "MIT-licensed code that teams can inspect, extend, fork, and self-host with confidence." },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">About VendorFlow</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-navy">
          Make professional supplier operations software accessible to businesses of every size.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-ink-muted">
          Too many growing businesses are stuck choosing between fragile spreadsheets and bloated,
          expensive enterprise procurement suites. VendorFlow was created to offer a clean,
          trustworthy middle ground: powerful onboarding, document expiry tracking, approvals, and
          compliance reporting—free and open source for everyone.
        </p>
      </div>

      <div className="mt-14">
        <h2 className="text-xl font-bold text-navy">Our core values</h2>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {VALUES.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="rounded-2xl border border-line bg-surface p-6 shadow-subtle">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-ink">{v.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{v.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-12 rounded-2xl border border-line bg-surface p-7">
        <h2 className="text-lg font-semibold text-navy">Built independently, maintained openly</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          VendorFlow is maintained by Ayush Gelot and open-source contributors. For partnership
          inquiries, custom feature requests, or security disclosures, reach out directly at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand hover:underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </div>

      <div className="mt-8">
        <BuyMeACoffee variant="card" />
      </div>
    </div>
  );
}
