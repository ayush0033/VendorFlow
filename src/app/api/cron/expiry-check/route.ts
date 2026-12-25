import { NextResponse } from "next/server";
import { mutateStore, makeId } from "@/lib/data/store";
import { EXPIRY_REMINDER_DAYS } from "@/lib/constants";
import { daysUntil } from "@/lib/utils";
import { buildExpiryAlertEmail, sendTransactionalEmail } from "@/lib/email/resend";
import { getAppUrl, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized cron invocation" }, { status: 401 });
  }

  const remindersCreated: Array<{ documentId: string; threshold: number; supplierName: string }> = [];

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ error: "Database admin client unavailable" }, { status: 500 });

    const { data: docs } = await admin
      .from("supplier_documents")
      .select("id, organization_id, name, status, expiration_date, last_reminder_days_sent, suppliers(company_name)")
      .not("expiration_date", "is", null)
      .is("deleted_at", null);

    for (const doc of docs ?? []) {
      const days = daysUntil(doc.expiration_date);
      if (days === null) continue;
      const supplierName = (doc.suppliers as { company_name?: string } | null)?.company_name ?? "Supplier";
      const sentDays = Array.isArray(doc.last_reminder_days_sent) ? [...doc.last_reminder_days_sent] : [];
      let nextStatus = doc.status;
      if (days < 0) nextStatus = "expired";
      else if (days <= 30 && nextStatus === "valid") nextStatus = "expiring_soon";

      for (const threshold of EXPIRY_REMINDER_DAYS) {
        const shouldAlert = threshold === 0 ? days <= 0 : days <= threshold && days > 0;
        if (shouldAlert && !sentDays.includes(threshold)) {
          sentDays.push(threshold);
          const dedupeKey = `exp-${doc.id}-${threshold}`;
          const { error } = await admin.from("notifications").insert({
            organization_id: doc.organization_id,
            type: threshold === 0 ? "document_expired" : "document_expiring",
            title: threshold === 0 ? `Document Expired: ${doc.name}` : `Document Expiring in ${days}d`,
            message: `${supplierName} — ${doc.name} requires attention.`,
            link: "/app/documents",
            dedupe_key: dedupeKey,
          });
          if (!error) remindersCreated.push({ documentId: doc.id, threshold, supplierName });
        }
      }

      if (nextStatus !== doc.status || sentDays.length !== (doc.last_reminder_days_sent?.length ?? 0)) {
        await admin.from("supplier_documents").update({ status: nextStatus, last_reminder_days_sent: sentDays }).eq("id", doc.id);
      }
    }
  } else {
    mutateStore((store) => {
      const now = new Date().toISOString();
      for (const doc of store.documents) {
        if (!doc.expirationDate) continue;
        const days = daysUntil(doc.expirationDate);
        if (days === null) continue;
        if (days < 0) doc.status = "expired";
        else if (days <= 30 && doc.status === "valid") doc.status = "expiring_soon";

        for (const threshold of EXPIRY_REMINDER_DAYS) {
          const shouldAlert = threshold === 0 ? days <= 0 : days <= threshold && days > 0;
          const dedupeKey = `exp-${doc.id}-${threshold}`;
          if (shouldAlert && !doc.lastReminderDaysSent.includes(threshold) && !store.notifications.some((n) => n.dedupeKey === dedupeKey)) {
            doc.lastReminderDaysSent.push(threshold);
            store.notifications.unshift({
              id: makeId("ntf"),
              organizationId: doc.organizationId,
              userId: null,
              type: threshold === 0 ? "document_expired" : "document_expiring",
              title: threshold === 0 ? `Document Expired: ${doc.name}` : `Document Expiring in ${days}d`,
              message: `${doc.supplierName} — ${doc.name} requires attention.`,
              link: "/app/documents",
              isRead: false,
              dedupeKey,
              createdAt: now,
            });
            remindersCreated.push({ documentId: doc.id, threshold, supplierName: doc.supplierName });
          }
        }
      }
    });
  }

  if (remindersCreated.length > 0 && process.env.RESEND_API_KEY && process.env.MASTER_ADMIN_EMAIL) {
    await sendTransactionalEmail({
      to: process.env.MASTER_ADMIN_EMAIL,
      subject: `VendorFlow: ${remindersCreated.length} document expiration alert(s)`,
      html: buildExpiryAlertEmail({
        supplierName: `${remindersCreated.length} supplier document(s)`,
        documentName: "Scheduled Compliance Check",
        daysRemaining: 0,
        dashboardUrl: `${getAppUrl()}/app/documents`,
      }),
    });
  }

  return NextResponse.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    remindersCreated: remindersCreated.length,
    details: remindersCreated,
  });
}
