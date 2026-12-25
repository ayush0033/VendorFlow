import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore } from "@/lib/data/store";
import { getServerEnvStatus } from "@/lib/env";

export async function GET(request: Request) {
  const session = await getServerSessionContext();
  if (!session || !session.isMasterAdmin) {
    return NextResponse.json({ error: "Forbidden: Master Administrator access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const rangeDays = Number(searchParams.get("days") ?? "30") || 30;
  const cutoff = Date.now() - rangeDays * 24 * 60 * 60 * 1000;

  const store = readStore();
  const events = store.analyticsEvents.filter((e) => new Date(e.createdAt).getTime() >= cutoff);

  const uniqueSessions = new Set(events.map((e) => e.sessionId)).size;
  const dauCutoff = Date.now() - 24 * 60 * 60 * 1000;
  const wauCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const pageCounts: Record<string, number> = {};
  const deviceCounts: Record<string, number> = {};
  const featureCounts: Record<string, number> = {};

  for (const ev of events) {
    if (ev.eventType === "page_view") {
      pageCounts[ev.path] = (pageCounts[ev.path] ?? 0) + 1;
    }
    if (ev.eventType === "feature_used" && ev.label) {
      featureCounts[ev.label] = (featureCounts[ev.label] ?? 0) + 1;
    }
    deviceCounts[ev.deviceCategory] = (deviceCounts[ev.deviceCategory] ?? 0) + 1;
  }

  const topPages = Object.entries(pageCounts)
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);

  const deviceBreakdown = Object.entries(deviceCounts).map(([name, value]) => ({ name, value }));
  const topFeatures = Object.entries(featureCounts)
    .map(([feature, count]) => ({ feature, count }))
    .sort((a, b) => b.count - a.count);

  const orgSummaries = store.organizations.map((o) => ({
    id: o.id,
    name: o.name,
    industry: o.industry,
    country: o.country,
    memberCount: store.members.filter((m) => m.organizationId === o.id).length,
    supplierCount: store.suppliers.filter((s) => s.organizationId === o.id).length,
    createdAt: o.createdAt,
  }));

  const env = getServerEnvStatus();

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
    topPages,
    topFeatures,
    deviceBreakdown,
    organizations: orgSummaries,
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
