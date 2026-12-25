import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { mutateStore, makeId } from "@/lib/data/store";

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session || !session.isMasterAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const now = new Date().toISOString();

  const result = mutateStore((store) => {
    if (body.type === "feature_flag" && typeof body.id === "string") {
      const flag = store.featureFlags.find((f) => f.id === body.id);
      if (!flag) return null;
      flag.enabled = Boolean(body.enabled);
      flag.updatedAt = now;
      store.auditLogs.unshift({
        id: makeId("aud"),
        organizationId: null,
        actorId: session.userId,
        actorEmail: session.email,
        scope: "master_admin",
        action: "feature_flag.toggled",
        targetType: "feature_flag",
        targetId: flag.key,
        metadata: { enabled: flag.enabled },
        createdAt: now,
      });
      return { featureFlags: store.featureFlags };
    }

    if (body.type === "settings" && body.settings && typeof body.settings === "object") {
      if (typeof body.settings.maintenanceMode === "boolean") {
        store.settings.maintenanceMode = body.settings.maintenanceMode;
      }
      if (typeof body.settings.analyticsEnabled === "boolean") {
        store.settings.analyticsEnabled = body.settings.analyticsEnabled;
      }
      if (typeof body.settings.requireAnalyticsConsent === "boolean") {
        store.settings.requireAnalyticsConsent = body.settings.requireAnalyticsConsent;
      }
      if (typeof body.settings.allowPublicSignups === "boolean") {
        store.settings.allowPublicSignups = body.settings.allowPublicSignups;
      }
      store.settings.updatedAt = now;
      store.auditLogs.unshift({
        id: makeId("aud"),
        organizationId: null,
        actorId: session.userId,
        actorEmail: session.email,
        scope: "master_admin",
        action: "application_settings.updated",
        targetType: "application_settings",
        targetId: "singleton",
        metadata: { maintenanceMode: store.settings.maintenanceMode },
        createdAt: now,
      });
      return { settings: store.settings };
    }

    return null;
  });

  if (!result) {
    return NextResponse.json({ error: "Invalid settings update" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, ...result });
}
