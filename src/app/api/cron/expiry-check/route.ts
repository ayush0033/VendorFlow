import { NextResponse } from "next/server";
import { mutateStore, makeId } from "@/lib/data/store";
import { EXPIRY_REMINDER_DAYS } from "@/lib/constants";
import { daysUntil } from "@/lib/utils";
import { buildExpiryAlertEmail, sendTransactionalEmail } from "@/lib/email/resend";
import { getAppUrl } from "@/lib/env";

/**
 * Scheduled document expiry monitor (triggered by Vercel Cron or trusted scheduler).
 * Deduplicates reminders per (document, threshold) so alerts are never sent twice.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized cron invocation" }, { status: 401 });
  }

  const remindersCreated: Array<{ documentId: string; threshold: number; supplierName: string }> = [];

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
        const alreadySent = doc.lastReminderDaysSent.includes(threshold);
        const dedupeKey = `exp-${doc.id}-${threshold}`;
        const existingNotification = store.notifications.some((n) => n.dedupeKey === dedupeKey);

        if (shouldAlert && !alreadySent && !existingNotification) {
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

  // Optionally dispatch emails if Resend is configured
  const emailAttempted = remindersCreated.length > 0 && Boolean(process.env.RESEND_API_KEY);
  if (emailAttempted) {
    const recipient = process.env.MASTER_ADMIN_EMAIL;
    if (recipient) {
      await sendTransactionalEmail({
        to: recipient,
        subject: `VendorFlow: ${remindersCreated.length} document expiration alert(s)`,
        html: buildExpiryAlertEmail({
          supplierName: `${remindersCreated.length} supplier document(s)`,
          documentName: "Scheduled Compliance Check",
          daysRemaining: 0,
          dashboardUrl: `${getAppUrl()}/app/documents`,
        }),
      });
    }
  }

  return NextResponse.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    remindersCreated: remindersCreated.length,
    details: remindersCreated,
  });
}
