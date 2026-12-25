import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { mutateStore, makeId } from "@/lib/data/store";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session || !session.isMasterAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    if (body.type === "feature_flag" && typeof body.id === "string") {
      const { data: flag } = await admin!
        .from("feature_flags")
        .update({ enabled: Boolean(body.enabled), updated_at: now })
        .eq("id", body.id)
        .select("*")
        .maybeSingle();
      if (!flag) return NextResponse.json({ error: "Flag not found" }, { status: 404 });
      await admin!.from("audit_logs").insert({
        organization_id: null,
        actor_id: session.userId,
        actor_email: session.email,
        scope: "master_admin",
        action: "feature_flag.toggled",
        target_type: "feature_flag",
        target_id: flag.key,
        metadata: { enabled: flag.enabled },
      });
      const { data: allFlags } = await admin!.from("feature_flags").select("*").order("key");
      return NextResponse.json({
        ok: true,
        featureFlags: (allFlags ?? []).map((f) => ({ id: f.id, key: f.key, name: f.name, description: f.description, enabled: f.enabled, updatedAt: f.updated_at })),
      });
    }

    if (body.type === "settings" && body.settings && typeof body.settings === "object") {
      const patch: Record<string, unknown> = { updated_at: now };
      if (typeof body.settings.maintenanceMode === "boolean") patch.maintenance_mode = body.settings.maintenanceMode;
      if (typeof body.settings.analyticsEnabled === "boolean") patch.analytics_enabled = body.settings.analyticsEnabled;
      if (typeof body.settings.requireAnalyticsConsent === "boolean") patch.require_analytics_consent = body.settings.requireAnalyticsConsent;
      if (typeof body.settings.allowPublicSignups === "boolean") patch.allow_public_signups = body.settings.allowPublicSignups;

      const { data: row } = await admin!.from("application_settings").update(patch).eq("id", 1).select("*").single();
      return NextResponse.json({
        ok: true,
        settings: row
          ? {
              maintenanceMode: row.maintenance_mode,
              analyticsEnabled: row.analytics_enabled,
              requireAnalyticsConsent: row.require_analytics_consent,
              allowPublicSignups: row.allow_public_signups,
              defaultExpiryReminderDays: row.default_expiry_reminder_days,
              supportEmail: row.support_email,
              updatedAt: row.updated_at,
            }
          : null,
      });
    }

    return NextResponse.json({ error: "Invalid settings update" }, { status: 400 });
  }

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
      if (typeof body.settings.maintenanceMode === "boolean") store.settings.maintenanceMode = body.settings.maintenanceMode;
      if (typeof body.settings.analyticsEnabled === "boolean") store.settings.analyticsEnabled = body.settings.analyticsEnabled;
      if (typeof body.settings.requireAnalyticsConsent === "boolean") store.settings.requireAnalyticsConsent = body.settings.requireAnalyticsConsent;
      if (typeof body.settings.allowPublicSignups === "boolean") store.settings.allowPublicSignups = body.settings.allowPublicSignups;
      store.settings.updatedAt = now;
      return { settings: store.settings };
    }
    return null;
  });

  if (!result) return NextResponse.json({ error: "Invalid settings update" }, { status: 400 });
  return NextResponse.json({ ok: true, ...result });
}
