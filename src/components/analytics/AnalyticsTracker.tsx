"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";

const CONSENT_KEY = "vf_analytics_consent";
const SESSION_KEY = "vf_analytics_session";

function detectDevice(): "desktop" | "tablet" | "mobile" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

function detectBrowser(): string {
  if (typeof navigator === "undefined") return "Unknown";
  const ua = navigator.userAgent;
  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("Chrome/")) return "Chrome";
  if (ua.includes("Firefox/")) return "Firefox";
  if (ua.includes("Safari/")) return "Safari";
  return "Other";
}

function getOrCreateSessionId(): string {
  try {
    let existing = window.sessionStorage.getItem(SESSION_KEY);
    if (!existing) {
      existing = `s_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
      window.sessionStorage.setItem(SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return "s_ephemeral";
  }
}

export function trackEvent(
  eventType:
    | "page_view"
    | "feature_used"
    | "button_click"
    | "signup_completed"
    | "onboarding_started"
    | "onboarding_completed",
  path: string,
  label?: string
) {
  try {
    if (window.localStorage.getItem(CONSENT_KEY) !== "granted") return;
    const payload = {
      sessionId: getOrCreateSessionId(),
      eventType,
      path,
      label: label ?? null,
      deviceCategory: detectDevice(),
      browserCategory: detectBrowser(),
      referrer: document.referrer ? new URL(document.referrer).hostname : "direct",
    };
    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Analytics must never disrupt application workflows
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (!saved) {
        setShowBanner(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    if (!pathname) return;
    trackEvent("page_view", pathname, document.title?.slice(0, 80));
  }, [pathname]);

  const decide = (value: "granted" | "denied") => {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // ignore
    }
    setShowBanner(false);
    if (value === "granted" && pathname) {
      trackEvent("page_view", pathname, document.title?.slice(0, 80));
    }
  };

  if (!showBanner) return null;

  return (
    <div
      role="region"
      aria-label="Privacy and analytics notice"
      className="no-print fixed bottom-4 left-4 z-50 max-w-sm rounded-2xl border border-line bg-surface/95 p-4 shadow-elevated backdrop-blur-sm"
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs font-semibold text-ink">Privacy-first analytics</p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
            VendorFlow uses optional first-party page analytics to improve the product. No ad
            trackers, no form contents, and no personal document data are ever collected.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => decide("granted")}
              className="rounded-full bg-navy px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-navy-600 transition-colors"
            >
              Allow Analytics
            </button>
            <button
              onClick={() => decide("denied")}
              className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-slate-50 transition-colors"
            >
              Decline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
