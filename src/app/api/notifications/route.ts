import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore } from "@/lib/data/store";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const store = readStore();
  const notifications = store.notifications
    .filter((n) => n.organizationId === session.activeOrganizationId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const preferences = store.notificationPreferences.find(
    (p) => p.organizationId === session.activeOrganizationId && p.userId === session.userId
  ) ?? {
    organizationId: session.activeOrganizationId,
    userId: session.userId,
    emailEnabled: true,
    inAppEnabled: true,
    expiryAlerts: true,
    approvalAlerts: true,
    onboardingAlerts: true,
    teamAlerts: true,
  };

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

  mutateStore((store) => {
    if (body.action === "mark_all_read") {
      for (const n of store.notifications) {
        if (n.organizationId === session.activeOrganizationId) n.isRead = true;
      }
      return;
    }

    if (typeof body.id === "string") {
      const n = store.notifications.find(
        (item) => item.id === body.id && item.organizationId === session.activeOrganizationId
      );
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
