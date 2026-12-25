"use client";

import React, { useEffect, useState } from "react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { useToast } from "@/components/ui/toast";
import type { ApplicationSettings, FeatureFlag } from "@/lib/types/domain";

export default function MasterAdminSettingsPage() {
  const { toast } = useToast();
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [settings, setSettings] = useState<ApplicationSettings | null>(null);

  useEffect(() => {
    fetch("/api/master-admin/overview")
      .then((r) => r.json())
      .then((d) => {
        setFlags(d.featureFlags ?? []);
        setSettings(d.settings ?? null);
      });
  }, []);

  const toggleFlag = async (flag: FeatureFlag) => {
    const res = await fetch("/api/master-admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "feature_flag", id: flag.id, enabled: !flag.enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setFlags(data.featureFlags);
      toast({ type: "success", title: `${flag.name} ${!flag.enabled ? "enabled" : "disabled"}` });
    }
  };

  const toggleSetting = async (key: keyof ApplicationSettings) => {
    if (!settings) return;
    const nextVal = !settings[key];
    const res = await fetch("/api/master-admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "settings", settings: { [key]: nextVal } }),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      toast({ type: "success", title: "Platform setting updated" });
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">System Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">Manage feature flags, maintenance mode, and analytics configuration.</p>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle space-y-4">
        <h2 className="text-sm font-semibold text-ink">Application Controls</h2>
        {settings &&
          ([
            ["maintenanceMode", "Maintenance Mode", "Display a maintenance notice across public & workspace routes."],
            ["analyticsEnabled", "First-Party Analytics", "Enable aggregate page-view and feature usage tracking."],
            ["requireAnalyticsConsent", "Require Analytics Consent Banner", "Show explicit opt-in privacy notice before tracking."],
            ["allowPublicSignups", "Allow Public Signups", "Let new organizations register via /signup."],
          ] as const).map(([key, title, desc]) => (
            <label key={key} className="flex items-center justify-between gap-4 border-b border-line/60 pb-3.5 last:border-0 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-ink">{title}</p>
                <p className="text-[11px] text-ink-muted">{desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings[key])}
                onChange={() => toggleSetting(key)}
                className="h-4 w-4 accent-navy"
              />
            </label>
          ))}
      </div>

      <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle space-y-3">
        <h2 className="text-sm font-semibold text-ink">Feature Flags</h2>
        {flags.map((flag) => (
          <label key={flag.id} className="flex items-center justify-between gap-4 border-b border-line/60 pb-3 last:border-0 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-ink">{flag.name}</p>
              <p className="text-[11px] text-ink-muted">{flag.description}</p>
            </div>
            <input
              type="checkbox"
              checked={flag.enabled}
              onChange={() => toggleFlag(flag)}
              className="h-4 w-4 accent-brand"
            />
          </label>
        ))}
      </div>
    </PageTransition>
  );
}
