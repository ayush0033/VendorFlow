"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatRelativeTime } from "@/lib/utils";
import type { AppNotification, NotificationPreference } from "@/lib/types/domain";

export default function NotificationsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreference | null>(null);

  const load = async () => {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications ?? []);
      setPrefs(data.preferences ?? null);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
    toast({ type: "success", title: "All notifications marked as read" });
    await load();
  };

  const markOneRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await load();
  };

  const togglePref = async (key: keyof NotificationPreference) => {
    if (!prefs) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: next }),
    });
    toast({ type: "success", title: "Preferences updated" });
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Notifications</h1>
          <p className="mt-1 text-sm text-ink-muted">Alerts for expirations, onboarding submissions, approvals, and team invites.</p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead}>
          <CheckCheck className="h-3.5 w-3.5" /> Mark all as read
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markOneRead(n.id)}
              className={`rounded-2xl border p-4 transition-colors cursor-pointer ${
                n.isRead
                  ? "border-line bg-surface"
                  : "border-brand-200 bg-brand-50/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${n.isRead ? "bg-canvas text-ink-subtle" : "bg-navy text-white"}`}>
                    <Bell className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">{n.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{n.message}</p>
                    <Link href={n.link} className="mt-1.5 inline-block text-[11px] font-semibold text-brand hover:underline">
                      Open →
                    </Link>
                  </div>
                </div>
                <span className="shrink-0 text-[10px] text-ink-subtle">{formatRelativeTime(n.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-subtle space-y-3">
            <h2 className="text-sm font-semibold text-ink">Notification Preferences</h2>
            <p className="text-[11px] text-ink-muted">
              In-app notifications stay active even when Resend email credentials are not configured.
            </p>
            {prefs &&
              ([
                ["inAppEnabled", "In-app notifications"],
                ["emailEnabled", "Email alerts (Resend)"],
                ["expiryAlerts", "Document expiration alerts"],
                ["approvalAlerts", "Approval workflow updates"],
                ["onboardingAlerts", "Supplier onboarding alerts"],
                ["teamAlerts", "Team invitations"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between py-1.5 text-xs text-ink cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[key])}
                    onChange={() => togglePref(key)}
                    className="h-4 w-4 accent-navy"
                  />
                </label>
              ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
