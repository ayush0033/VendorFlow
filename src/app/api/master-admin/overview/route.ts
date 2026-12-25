import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore } from "@/lib/data/store";
import { getServerEnvStatus, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session || !session.isMasterAdmin) {
    return NextResponse.json({ error: "Forbidden: Master Administrator access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const rangeDays = Number(searchParams.get("days") ?? "30") || 30;
  const cutoffIso = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000).toISOString();
  const dauCutoff = Date.now() - 24 * 60 * 60 * 1000;
  const wauCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const env = getServerEnvStatus();

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const [
      { data: users },
      { data: orgs },
      { data: members },
      { data: suppliers },
      { data: docs },
      { data: invs },
      { data: aprs },
      { data: events },
      { data: logs },
      { data: flags },
      { data: settingsRow },
      { data: contacts },
    ] = await Promise.all([
      admin!.from("user_profiles").select("id, status"),
      admin!.from("organizations").select("id, name, industry, country, created_at"),
      admin!.from("organization_members").select("organization_id"),
      admin!.from("suppliers").select("organization_id"),
      admin!.from("supplier_documents").select("id"),
      admin!.from("supplier_invitations").select("id"),
      admin!.from("approval_requests").select("id"),
      admin!.from("product_analytics_events").select("*").gte("created_at", cutoffIso).order("created_at", { ascending: false }).limit(1000),
      admin!.from("audit_logs").select("*").in("scope", ["master_admin", "security"]).order("created_at", { ascending: false }).limit(50),
      admin!.from("feature_flags").select("*").order("key"),
      admin!.from("application_settings").select("*").eq("id", 1).maybeSingle(),
      admin!.from("contact_submissions").select("id, category, name, email, subject, created_at").order("created_at", { ascending: false }).limit(20),
    ]);

    const evList = events ?? [];
    const pageCounts: Record<string, number> = {};
    const deviceCounts: Record<string, number> = {};
    const featureCounts: Record<string, number> = {};

    for (const ev of evList) {
      if (ev.event_type === "page_view") pageCounts[ev.path] = (pageCounts[ev.path] ?? 0) + 1;
      if (ev.event_type === "feature_used" && ev.label) featureCounts[ev.label] = (featureCounts[ev.label] ?? 0) + 1;
      deviceCounts[ev.device_category] = (deviceCounts[ev.device_category] ?? 0) + 1;
    }

    const uniqueSessions = new Set(evList.map((e) => e.session_id)).size;
    return NextResponse.json({
      metrics: {
        totalUsers: (users ?? []).length,
        activeUsers: (users ?? []).filter((u) => u.status === "active").length,
        totalOrganizations: (orgs ?? []).length,
        totalSuppliers: (suppliers ?? []).length,
        totalDocuments: (docs ?? []).length,
        totalOnboardingRequests: (invs ?? []).length,
        totalApprovals: (aprs ?? []).length,
        pageViews: evList.filter((e) => e.event_type === "page_view").length,
        uniqueSessions,
        dau: new Set(evList.filter((e) => new Date(e.created_at).getTime() >= dauCutoff).map((e) => e.session_id)).size,
        wau: new Set(evList.filter((e) => new Date(e.created_at).getTime() >= wauCutoff).map((e) => e.session_id)).size,
        mau: uniqueSessions,
        onboardingStarted: evList.filter((e) => e.event_type === "onboarding_started").length,
        onboardingCompleted: evList.filter((e) => e.event_type === "onboarding_completed").length,
        errorCount: 0,
      },
      topPages: Object.entries(pageCounts).map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 8),
      topFeatures: Object.entries(featureCounts).map(([feature, count]) => ({ feature, count })).sort((a, b) => b.count - a.count),
      deviceBreakdown: Object.entries(deviceCounts).map(([name, value]) => ({ name, value })),
      organizations: (orgs ?? []).map((o) => ({
        id: o.id,
        name: o.name,
        industry: o.industry,
        country: o.country,
        memberCount: (members ?? []).filter((m) => m.organization_id === o.id).length,
        supplierCount: (suppliers ?? []).filter((s) => s.organization_id === o.id).length,
        createdAt: o.created_at,
      })),
      auditLogs: (logs ?? []).map((l) => ({
        id: l.id,
        actorEmail: l.actor_email,
        scope: l.scope,
        action: l.action,
        targetType: l.target_type,
        targetId: l.target_id,
        createdAt: l.created_at,
      })),
      featureFlags: (flags ?? []).map((f) => ({ id: f.id, key: f.key, name: f.name, description: f.description, enabled: f.enabled, updatedAt: f.updated_at })),
      settings: settingsRow
        ? {
            maintenanceMode: settingsRow.maintenance_mode,
            analyticsEnabled: settingsRow.analytics_enabled,
            requireAnalyticsConsent: settingsRow.require_analytics_consent,
            allowPublicSignups: settingsRow.allow_public_signups,
            defaultExpiryReminderDays: settingsRow.default_expiry_reminder_days,
            supportEmail: settingsRow.support_email,
            updatedAt: settingsRow.updated_at,
          }
        : null,
      systemStatus: {
        supabaseConfigured: env.supabaseConfigured,
        resendConfigured: env.resendConfigured,
        googleAuthConfigured: env.googleAuthConfigured,
        masterAdminConfigured: env.masterAdminConfigured,
        cronSecretConfigured: env.cronSecretConfigured,
        encryptionKeyConfigured: env.encryptionKeyConfigured,
        demoMode: false,
      },
      contactSubmissions: (contacts ?? []).map((c) => ({
        id: c.id,
        category: c.category,
        name: c.name,
        email: c.email,
        subject: c.subject,
        createdAt: c.created_at,
      })),
      isDemo: false,
    });
  }

  const cutoff = new Date(cutoffIso).getTime();
  const store = readStore();
  const events = store.analyticsEvents.filter((e) => new Date(e.createdAt).getTime() >= cutoff);
  const uniqueSessions = new Set(events.map((e) => e.sessionId)).size;
  const pageCounts: Record<string, number> = {};
  const deviceCounts: Record<string, number> = {};
  const featureCounts: Record<string, number> = {};

  for (const ev of events) {
    if (ev.eventType === "page_view") pageCounts[ev.path] = (pageCounts[ev.path] ?? 0) + 1;
    if (ev.eventType === "feature_used" && ev.label) featureCounts[ev.label] = (featureCounts[ev.label] ?? 0) + 1;
    deviceCounts[ev.deviceCategory] = (deviceCounts[ev.deviceCategory] ?? 0) + 1;
  }

  return NextResponse.json({
    metrics: {
      totalUsers: store.users.length,
      activeUsers: store.users.filter((u) => u.status === "active").length,
      totalOrganizations: store.organizations.length,
      totalSuppliers: store.suppliers.length,
      totalDocuments: store.documents.length,
      totalOnboardingRequests: store.invitations.length,
      totalApprovals: store.approvals.length,
      pageViews: events.filter((e) => e.eventType === "page_view").length,
      uniqueSessions,
      dau: new Set(events.filter((e) => new Date(e.createdAt).getTime() >= dauCutoff).map((e) => e.sessionId)).size,
      wau: new Set(events.filter((e) => new Date(e.createdAt).getTime() >= wauCutoff).map((e) => e.sessionId)).size,
      mau: uniqueSessions,
      onboardingStarted: events.filter((e) => e.eventType === "onboarding_started").length,
      onboardingCompleted: events.filter((e) => e.eventType === "onboarding_completed").length,
      errorCount: 0,
    },
    topPages: Object.entries(pageCounts).map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 8),
    topFeatures: Object.entries(featureCounts).map(([feature, count]) => ({ feature, count })).sort((a, b) => b.count - a.count),
    deviceBreakdown: Object.entries(deviceCounts).map(([name, value]) => ({ name, value })),
    organizations: store.organizations.map((o) => ({
      id: o.id,
      name: o.name,
      industry: o.industry,
      country: o.country,
      memberCount: store.members.filter((m) => m.organizationId === o.id).length,
      supplierCount: store.suppliers.filter((s) => s.organizationId === o.id).length,
      createdAt: o.createdAt,
    })),
    auditLogs: store.auditLogs.filter((l) => l.scope === "master_admin" || l.scope === "security").slice(0, 50),
    featureFlags: store.featureFlags,
    settings: store.settings,
    systemStatus: {
      supabaseConfigured: env.supabaseConfigured,
      resendConfigured: env.resendConfigured,
      googleAuthConfigured: env.googleAuthConfigured,
      masterAdminConfigured: env.masterAdminConfigured,
      cronSecretConfigured: env.cronSecretConfigured,
      encryptionKeyConfigured: env.encryptionKeyConfigured,
      demoMode: env.demoMode,
    },
    contactSubmissions: store.contactSubmissions.slice(0, 20),
    isDemo: session.isDemo,
  });
}
