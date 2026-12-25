import { NextResponse } from "next/server";
import { mutateStore, makeId } from "@/lib/data/store";
import { analyticsEventSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";

/**
 * First-party privacy-conscious analytics ingestion endpoint.
 * Intentionally rejects form contents, tokens, or PII payloads.
 */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`analytics:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid event" }, { status: 400 });
  }

  const data = parsed.data;
  mutateStore((store) => {
    if (!store.settings.analyticsEnabled) return;
    store.analyticsEvents.unshift({
      id: makeId("an"),
      sessionId: data.sessionId,
      userId: null,
      eventType: data.eventType,
      path: data.path.split("?")[0] ?? "/", // Strip query params so tokens/emails never enter analytics
      label: data.label ?? null,
      deviceCategory: data.deviceCategory,
      browserCategory: data.browserCategory,
      referrer: data.referrer ?? "direct",
      region: "Global",
      durationSeconds: data.durationSeconds ?? null,
      isDemo: true,
      createdAt: new Date().toISOString(),
    });
    if (store.analyticsEvents.length > 1000) {
      store.analyticsEvents = store.analyticsEvents.slice(0, 1000);
    }
  });

  return NextResponse.json({ ok: true });
}
