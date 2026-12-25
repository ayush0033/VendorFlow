import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, Building2, CheckCircle2, HardHat, Laptop, Truck, Wrench } from "lucide-react";

export const metadata: Metadata = {
  title: "Solutions",
  description: "How manufacturing, construction, logistics, IT, professional services, and SMBs use VendorFlow.",
};

const SOLUTIONS = [
  {
    icon: Wrench,
    title: "Manufacturing",
    summary: "Keep raw-material suppliers, precision subcontractors, and quality auditors continuously certified.",
    points: [
      "Track ISO 9001, IATF 16949, and calibration certificates",
      "Flag suppliers automatically when liability coverage lapses",
      "Centralize multi-plant vendor records under one organization",
    ],
  },
  {
    icon: HardHat,
    title: "Construction",
    summary: "Standardize subcontractor onboarding before anyone steps onto a job site.",
    points: [
      "Collect COI insurance documents, trade licenses, and safety plans",
      "Mobile-first supplier portal designed for field contractors",
      "30/14/7-day renewal alerts prevent compliance gaps mid-project",
    ],
  },
  {
    icon: Truck,
    title: "Logistics & Supply Chain",
    summary: "Maintain verified regional carriers, bonded warehouses, and fleet maintenance partners.",
    points: [
      "Organize vendors by region, freight category, and approval status",
      "Audit-ready exportable supplier & expiration reports",
      "Suspend non-compliant carriers with full decision history",
    ],
  },
  {
    icon: Briefcase,
    title: "Professional Services",
    summary: "Onboard agencies, consultants, and contractors without endless email back-and-forth.",
    points: [
      "Collect W-9/W-8 tax documentation and signed MSAs in one place",
      "Independent reviewer sign-off protects procurement governance",
      "Clean internal notes for vendor performance context",
    ],
  },
  {
    icon: Laptop,
    title: "IT & Software Companies",
    summary: "Gain visibility into SaaS vendors, security partners, and sub-processors.",
    points: [
      "Track SOC 2, pen-test letters, and DPA renewals",
      "Maintain clear approval trails for vendor security reviews",
      "Role-based permissions for engineering, legal, and finance teams",
    ],
  },
  {
    icon: Building2,
    title: "Small & Medium Businesses",
    summary: "Enterprise-grade clarity without enterprise cost, consultants, or months of setup.",
    points: [
      "100% free and open-source with zero seat limits",
      "Replace fragile spreadsheets in minutes",
      "Grow from one workspace to multiple organizations seamlessly",
    ],
  },
];

export default function SolutionsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">Industry Solutions</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-navy">
          Adaptable supplier operations for every growing industry.
        </h1>
        <p className="mt-4 text-base text-ink-muted">
          Whether you manage twenty local contractors or hundreds of global manufacturers,
          VendorFlow keeps documents, renewals, and approvals organized.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {SOLUTIONS.map((sol) => {
          const Icon = sol.icon;
          return (
            <div key={sol.title} className="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-subtle hover:shadow-card transition-shadow">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-ink">{sol.title}</h2>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">{sol.summary}</p>
              <ul className="mt-5 space-y-2.5 flex-1">
                {sol.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2 text-xs text-ink">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className="mt-6 inline-flex items-center text-xs font-semibold text-brand hover:underline"
              >
                Start with {sol.title} →
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
