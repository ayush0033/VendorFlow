import { NextResponse } from "next/server";
import { mutateStore, makeId } from "@/lib/data/store";
import { analyticsEventSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`analytics:${ip}`, 60, 60_000);
  if (!rl.allowed) return NextResponse.json({ ok: false }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Invalid event" }, { status: 400 });

  const data = parsed.data;
  const cleanPath = data.path.split("?")[0] ?? "/";

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("analytics_sessions").upsert(
        {
          id: data.sessionId,
          device_category: data.deviceCategory,
          browser_category: data.browserCategory,
          referrer: data.referrer ?? "direct",
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );
      await admin.from("product_analytics_events").insert({
        session_id: data.sessionId,
        event_type: data.eventType,
        path: cleanPath,
        label: data.label ?? null,
        device_category: data.deviceCategory,
        browser_category: data.browserCategory,
        referrer: data.referrer ?? "direct",
        duration_seconds: data.durationSeconds ?? null,
      });
    }
    return NextResponse.json({ ok: true });
  }

  mutateStore((store) => {
    if (!store.settings.analyticsEnabled) return;
    store.analyticsEvents.unshift({
      id: makeId("an"),
      sessionId: data.sessionId,
      userId: null,
      eventType: data.eventType,
      path: cleanPath,
      label: data.label ?? null,
      deviceCategory: data.deviceCategory,
      browserCategory: data.browserCategory,
      referrer: data.referrer ?? "direct",
      region: "Global",
      durationSeconds: data.durationSeconds ?? null,
      isDemo: true,
      createdAt: new Date().toISOString(),
    });
    if (store.analyticsEvents.length > 1000) store.analyticsEvents = store.analyticsEvents.slice(0, 1000);
  });

  return NextResponse.json({ ok: true });
}
