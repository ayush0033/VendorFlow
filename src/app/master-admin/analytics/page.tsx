"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { CountUp } from "@/components/motion/MotionPrimitives";

const COLORS = ["#14213D", "#625BFF", "#16B8A6", "#F59E0B"];

interface AnalyticsPayload {
  metrics: Record<string, number>;
  topPages: Array<{ path: string; views: number }>;
  deviceBreakdown: Array<{ name: string; value: number }>;
  topFeatures: Array<{ feature: string; count: number }>;
}

export default function MasterAdminAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AnalyticsPayload | null>(null);

  useEffect(() => {
    fetch(`/api/master-admin/overview?days=${days}`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, [days]);

  if (!data) return <div className="py-16 text-center text-sm text-ink-muted">Loading analytics...</div>;
  const m = data.metrics;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Product Analytics</h1>
          <p className="mt-1 text-sm text-ink-muted">
            First-party, consent-gated analytics — zero third-party ad trackers, zero form contents collected.
          </p>
        </div>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-medium text-ink"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {([
          ["Page Views", m.pageViews ?? 0],
          ["DAU (24h)", m.dau ?? 0],
          ["WAU (7d)", m.wau ?? 0],
          ["MAU / Sessions", m.mau ?? 0],
        ] as Array<[string, number]>).map(([label, val]) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-5 shadow-subtle">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-navy">
              <CountUp value={val} />
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl border border-line bg-surface p-6 shadow-subtle">
          <h2 className="text-sm font-semibold text-ink mb-4">Most Visited Pages</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topPages}>
                <XAxis dataKey="path" tick={{ fontSize: 10, fill: "#727B8D" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#727B8D" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="views" fill="#625BFF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-line bg-surface p-6 shadow-subtle">
          <h2 className="text-sm font-semibold text-ink mb-4">Device Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.deviceBreakdown} dataKey="value" nameKey="name" innerRadius={50} outerRadius={84} paddingAngle={3}>
                  {data.deviceBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle">
        <h2 className="text-sm font-semibold text-ink mb-3">Onboarding Funnel</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-ink-muted">Started</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-navy">{m.onboardingStarted ?? 0}</p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-ink-muted">Completed</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-teal-700">{m.onboardingCompleted ?? 0}</p>
          </div>
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-ink-muted">Completion Rate</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-brand">
              {m.onboardingStarted > 0 ? Math.round((m.onboardingCompleted / m.onboardingStarted) * 100) : 0}%
            </p>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
