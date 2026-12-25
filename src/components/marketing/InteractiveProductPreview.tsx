"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileWarning,
  Search,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TREND_DATA = [
  { day: "Jan 01", onboarded: 18, renewals: 10 },
  { day: "Jan 06", onboarded: 24, renewals: 14 },
  { day: "Jan 11", onboarded: 29, renewals: 18 },
  { day: "Jan 16", onboarded: 27, renewals: 21 },
  { day: "Jan 21", onboarded: 36, renewals: 25 },
  { day: "Jan 26", onboarded: 42, renewals: 28 },
  { day: "Jan 31", onboarded: 48, renewals: 32 },
];

const TABS = [
  { id: "dashboard", label: "Supplier Dashboard", icon: Building2 },
  { id: "approvals", label: "Approval Queue", icon: CheckCircle2 },
  { id: "expiry", label: "Expiry Timeline", icon: FileWarning },
  { id: "performance", label: "Compliance Health", icon: TrendingUp },
] as const;

type PreviewTab = (typeof TABS)[number]["id"];

export function InteractiveProductPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("dashboard");

  return (
    <div className="rounded-3xl border border-line bg-canvas p-2 sm:p-3 shadow-elevated">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        {/* Top window bar with view switcher */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-line bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-teal-300" />
            <span className="ml-2 rounded-full bg-canvas px-3 py-1 text-[11px] font-medium text-ink-muted border border-line">
              app.vendorflow.local / preview
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-full bg-canvas p-1 border border-line">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive ? "text-white" : "text-ink-muted hover:text-ink"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="preview-active-pill"
                      className="absolute inset-0 rounded-full bg-navy"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10 hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive canvas styled after the airy modern B2B SaaS layout */}
        <div className="bg-canvas/70 p-4 sm:p-6">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                {/* Full-width Overview card combining chart + 3 nested KPI cards */}
                <div className="rounded-2xl border border-line bg-surface p-5">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div>
                      <p className="text-xs font-semibold text-ink">Overview</p>
                      <p className="text-[11px] text-ink-muted">Sample preview data — illustrative layout</p>
                    </div>
                    <span className="rounded-full border border-line bg-canvas px-3 py-1 text-[11px] font-medium text-ink">
                      Monthly
                    </span>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <div className="lg:col-span-6 h-40 rounded-xl border border-line/70 bg-canvas/30 p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl font-bold tabular-nums text-ink">48</span>
                        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 border border-teal-200">
                          +24.6%
                        </span>
                        <span className="text-[11px] text-ink-muted">Active suppliers</span>
                      </div>
                      <ResponsiveContainer width="100%" height={98}>
                        <AreaChart data={TREND_DATA}>
                          <defs>
                            <linearGradient id="vfTealFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#16B8A6" stopOpacity={0.22} />
                              <stop offset="95%" stopColor="#16B8A6" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="day" hide />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "12px",
                              border: "1px solid #E6E9F0",
                              fontSize: "11px",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="onboarded"
                            stroke="#16B8A6"
                            strokeWidth={2}
                            fill="url(#vfTealFill)"
                          />
                          <Area
                            type="monotone"
                            dataKey="renewals"
                            stroke="#625BFF"
                            strokeDasharray="4 4"
                            strokeWidth={1.8}
                            fill="transparent"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { label: "Review Time", value: "4h 12m", delta: "-18%", positive: true, icon: Clock },
                        { label: "Suppliers", value: "326", delta: "+23%", positive: true, icon: Building2 },
                        { label: "Expiring Soon", value: "7", delta: "30d", positive: false, icon: FileWarning },
                      ].map((kpi) => {
                        const Icon = kpi.icon;
                        return (
                          <div key={kpi.label} className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-3.5">
                            <div className="flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-canvas text-ink-muted">
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              <span className="text-[11px] font-medium text-ink-muted leading-tight">{kpi.label}</span>
                            </div>
                            <div className="mt-4">
                              <p className="text-xl font-bold tabular-nums text-ink">{kpi.value}</p>
                              <span
                                className={cn(
                                  "mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                  kpi.positive ? "bg-teal-50 text-teal-700" : "bg-rose-50 text-rose-700"
                                )}
                              >
                                {kpi.delta}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Bottom asymmetric 2-column workspace: Supplier table + Document preview cards */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 rounded-2xl border border-line bg-surface p-4">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-semibold text-ink">Supplier Management</span>
                      <div className="flex items-center gap-2">
                        <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-canvas border border-line px-2.5 py-1 text-[10px] text-ink-muted">
                          <Search className="h-3 w-3" /> Search
                        </span>
                        <span className="rounded-full bg-navy px-2.5 py-1 text-[10px] font-semibold text-white">
                          + Add Supplier
                        </span>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-line text-[10px] font-medium uppercase tracking-wider text-ink-subtle">
                            <th className="pb-2 pr-3">Company</th>
                            <th className="pb-2 pr-3">Category</th>
                            <th className="pb-2 pr-3">Region</th>
                            <th className="pb-2">Compliance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line/60">
                          {[
                            { name: "Nordic Steel Works", cat: "Raw Material", catCls: "bg-violet-50 text-violet-700", loc: "Sweden", st: "Valid", stCls: "bg-teal-50 text-teal-700" },
                            { name: "Harborline Logistics", cat: "Freight", catCls: "bg-sky-50 text-sky-700", loc: "United States", st: "Expiring", stCls: "bg-amber-50 text-amber-700" },
                            { name: "Kestrel Cloud Security", cat: "IT Services", catCls: "bg-brand-50 text-brand-700", loc: "India", st: "In Review", stCls: "bg-slate-100 text-slate-700" },
                            { name: "VerdaPack Solutions", cat: "Packaging", catCls: "bg-teal-50 text-teal-700", loc: "Italy", st: "Submitted", stCls: "bg-sky-50 text-sky-700" },
                          ].map((row) => (
                            <tr key={row.name} className="hover:bg-canvas/50">
                              <td className="py-2.5 pr-3 font-medium text-ink whitespace-nowrap">{row.name}</td>
                              <td className="py-2.5 pr-3">
                                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap", row.catCls)}>
                                  {row.cat}
                                </span>
                              </td>
                              <td className="py-2.5 pr-3 text-ink-muted whitespace-nowrap">{row.loc}</td>
                              <td className="py-2.5">
                                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap", row.stCls)}>
                                  {row.st}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Miniature Agreement Contracts / Documents grid */}
                  <div className="lg:col-span-5 rounded-2xl border border-line bg-surface p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-ink">
                        Agreement Contracts <span className="font-normal text-ink-muted">(12)</span>
                      </span>
                      <span className="text-[10px] text-ink-muted">Private Vault</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { company: "Nordic Steel", flag: "Need update", flagged: true, hovered: false },
                        { company: "Harborline", flag: "Valid", flagged: false, hovered: true },
                        { company: "Atlas Lab", flag: "Need update", flagged: true, hovered: false },
                        { company: "VerdaPack", flag: "Pending", flagged: false, hovered: false },
                      ].map((doc) => (
                        <div
                          key={doc.company}
                          className="group relative rounded-xl border border-line bg-canvas/50 p-2.5 transition-all hover:border-brand/30 hover:bg-surface"
                        >
                          <div className="relative h-14 rounded-lg border border-line/80 bg-surface p-2">
                            <div className="space-y-1">
                              <div className="h-1 w-2/3 rounded bg-slate-200" />
                              <div className="h-1 w-full rounded bg-slate-100" />
                              <div className="h-1 w-5/6 rounded bg-slate-100" />
                              <div className="h-1 w-1/2 rounded bg-slate-100" />
                            </div>
                            {doc.flagged && (
                              <span className="absolute top-1.5 left-1.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-semibold text-rose-600 border border-rose-200">
                                Need update
                              </span>
                            )}
                            {doc.hovered && (
                              <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-navy/5">
                                <span className="rounded-full bg-navy px-3 py-1 text-[10px] font-semibold text-white shadow-card">
                                  View
                                </span>
                              </span>
                            )}
                          </div>
                          <p className="mt-2 truncate text-[11px] font-medium text-ink">{doc.company}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "approvals" && (
              <motion.div
                key="approvals"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                {[
                  { title: "Kestrel Cloud Security", type: "New Supplier Approval", status: "Pending Review", meta: "2 documents attached", tone: "amber" },
                  { title: "VerdaPack FSC Certificate", type: "Document Verification", status: "Awaiting Reviewer", meta: "Submitted 1 day ago", tone: "brand" },
                  { title: "Nordic Steel ISO 9001 v2", type: "Renewal Verified", status: "Approved", meta: "Signed off by Procurement", tone: "teal" },
                ].map((card) => (
                  <div key={card.title} className="rounded-2xl border border-line bg-surface p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                        {card.type}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                          card.tone === "teal"
                            ? "bg-teal-50 text-teal-700"
                            : card.tone === "brand"
                              ? "bg-brand-50 text-brand-700"
                              : "bg-amber-50 text-amber-700"
                        )}
                      >
                        {card.status}
                      </span>
                    </div>
                    <h4 className="mt-3 text-sm font-semibold text-ink">{card.title}</h4>
                    <p className="mt-1 text-xs text-ink-muted">{card.meta}</p>
                    <div className="mt-4 flex items-center gap-2">
                      <span className="rounded-full bg-navy px-3 py-1 text-[11px] font-medium text-white">
                        Approve
                      </span>
                      <span className="rounded-full border border-line px-3 py-1 text-[11px] font-medium text-ink-muted">
                        Request changes
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === "expiry" && (
              <motion.div
                key="expiry"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="rounded-2xl border border-line bg-surface p-5 space-y-3"
              >
                {[
                  { doc: "Commercial General Liability Policy", supplier: "Redwood Industrial HVAC", label: "Expired 9d ago", pct: 100, bar: "bg-rose-500" },
                  { doc: "ISO/IEC 17025 Accreditation", supplier: "Atlas Calibration Lab", label: "Expires in 6d", pct: 88, bar: "bg-amber-500" },
                  { doc: "Cargo & Transit Insurance COI", supplier: "Harborline Logistics", label: "Expires in 12d", pct: 74, bar: "bg-amber-400" },
                  { doc: "ISO 9001:2015 Quality Certificate", supplier: "Nordic Steel Works", label: "Valid (210d left)", pct: 25, bar: "bg-teal-500" },
                ].map((item) => (
                  <div key={item.doc} className="rounded-xl border border-line p-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                      <div>
                        <p className="text-xs font-semibold text-ink">{item.doc}</p>
                        <p className="text-[11px] text-ink-muted">{item.supplier}</p>
                      </div>
                      <span className="text-xs font-medium text-ink">{item.label}</span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.pct}%` }}
                        transition={{ duration: 0.55 }}
                        className={cn("h-full rounded-full", item.bar)}
                      />
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === "performance" && (
              <motion.div
                key="performance"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                {[
                  { icon: ShieldCheck, label: "Document Compliance", value: "91%", desc: "Valid verified records across active suppliers", color: "text-teal-600 bg-teal-50" },
                  { icon: FileCheck2, label: "Approval Completion", value: "84%", desc: "Average decision turnaround under 5 hours", color: "text-brand bg-brand-50" },
                  { icon: Building2, label: "Onboarding Success", value: "96%", desc: "Suppliers completing mobile self-registration", color: "text-navy bg-navy-50" },
                ].map((metric) => {
                  const Icon = metric.icon;
                  return (
                    <div key={metric.label} className="rounded-2xl border border-line bg-surface p-5">
                      <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-xl", metric.color)}>
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <p className="mt-4 text-3xl font-bold tabular-nums text-ink">{metric.value}</p>
                      <p className="mt-1 text-xs font-semibold text-ink">{metric.label}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{metric.desc}</p>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
