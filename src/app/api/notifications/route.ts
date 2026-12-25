import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore } from "@/lib/data/store";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const defaultPrefs = {
    organizationId: session.activeOrganizationId,
    userId: session.userId,
    emailEnabled: true,
    inAppEnabled: true,
    expiryAlerts: true,
    approvalAlerts: true,
    onboardingAlerts: true,
    teamAlerts: true,
  };

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [{ data: rows }, { data: pref }] = await Promise.all([
      supabase!
        .from("notifications")
        .select("*")
        .eq("organization_id", session.activeOrganizationId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase!
        .from("notification_preferences")
        .select("*")
        .eq("organization_id", session.activeOrganizationId)
        .eq("user_id", session.userId)
        .maybeSingle(),
    ]);

    const notifications = (rows ?? []).map((n) => ({
      id: n.id,
      organizationId: n.organization_id,
      userId: n.user_id,
      type: n.type,
      title: n.title,
      message: n.message,
      link: n.link,
      isRead: n.is_read,
      createdAt: n.created_at,
    }));

    return NextResponse.json({
      notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length,
      preferences: pref
        ? {
            organizationId: pref.organization_id,
            userId: pref.user_id,
            emailEnabled: pref.email_enabled,
            inAppEnabled: pref.in_app_enabled,
            expiryAlerts: pref.expiry_alerts,
            approvalAlerts: pref.approval_alerts,
            onboardingAlerts: pref.onboarding_alerts,
            teamAlerts: pref.team_alerts,
          }
        : defaultPrefs,
    });
  }

  const store = readStore();
  const notifications = store.notifications
    .filter((n) => n.organizationId === session.activeOrganizationId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const preferences =
    store.notificationPreferences.find(
      (p) => p.organizationId === session.activeOrganizationId && p.userId === session.userId
    ) ?? defaultPrefs;

  return NextResponse.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
    preferences,
  });
}

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (body.action === "mark_all_read") {
      await supabase!.from("notifications").update({ is_read: true }).eq("organization_id", session.activeOrganizationId);
      return NextResponse.json({ ok: true });
    }
    if (typeof body.id === "string") {
      await supabase!.from("notifications").update({ is_read: true }).eq("id", body.id).eq("organization_id", session.activeOrganizationId);
      return NextResponse.json({ ok: true });
    }
    if (body.preferences && typeof body.preferences === "object") {
      await supabase!.from("notification_preferences").upsert({
        organization_id: session.activeOrganizationId,
        user_id: session.userId,
        email_enabled: Boolean(body.preferences.emailEnabled ?? true),
        in_app_enabled: Boolean(body.preferences.inAppEnabled ?? true),
        expiry_alerts: Boolean(body.preferences.expiryAlerts ?? true),
        approval_alerts: Boolean(body.preferences.approvalAlerts ?? true),
        onboarding_alerts: Boolean(body.preferences.onboardingAlerts ?? true),
        team_alerts: Boolean(body.preferences.teamAlerts ?? true),
      });
    }
    return NextResponse.json({ ok: true });
  }

  mutateStore((store) => {
    if (body.action === "mark_all_read") {
      for (const n of store.notifications) {
        if (n.organizationId === session.activeOrganizationId) n.isRead = true;
      }
      return;
    }
    if (typeof body.id === "string") {
      const n = store.notifications.find((item) => item.id === body.id && item.organizationId === session.activeOrganizationId);
      if (n) n.isRead = true;
      return;
    }
    if (body.preferences && typeof body.preferences === "object") {
      const existing = store.notificationPreferences.find(
        (p) => p.organizationId === session.activeOrganizationId && p.userId === session.userId
      );
      const next = {
        organizationId: session.activeOrganizationId,
        userId: session.userId,
        emailEnabled: Boolean(body.preferences.emailEnabled ?? true),
        inAppEnabled: Boolean(body.preferences.inAppEnabled ?? true),
        expiryAlerts: Boolean(body.preferences.expiryAlerts ?? true),
        approvalAlerts: Boolean(body.preferences.approvalAlerts ?? true),
        onboardingAlerts: Boolean(body.preferences.onboardingAlerts ?? true),
        teamAlerts: Boolean(body.preferences.teamAlerts ?? true),
      };
      if (existing) Object.assign(existing, next);
      else store.notificationPreferences.push(next);
    }
  });

  return NextResponse.json({ ok: true });
}
