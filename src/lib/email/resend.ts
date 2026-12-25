import { Resend } from "resend";
import { APP_NAME, CONTACT_EMAIL } from "../constants";
import { isResendConfigured } from "../env";

export interface EmailDispatchResult {
  sent: boolean;
  configured: boolean;
  providerMessageId?: string;
  notice?: string;
}

function getResendClient(): Resend | null {
  if (!isResendConfigured()) return null;
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<EmailDispatchResult> {
  const client = getResendClient();
  const from = process.env.RESEND_FROM_EMAIL;

  if (!client || !from) {
    return {
      sent: false,
      configured: false,
      notice:
        "Resend is not configured (missing RESEND_API_KEY or RESEND_FROM_EMAIL). In-app notifications remain active; configure Resend in .env.local to enable email delivery.",
    };
  }

  try {
    const response = await client.emails.send({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      replyTo: params.replyTo ?? CONTACT_EMAIL,
    });

    if (response.error) {
      return {
        sent: false,
        configured: true,
        notice: response.error.message,
      };
    }

    return {
      sent: true,
      configured: true,
      providerMessageId: response.data?.id,
    };
  } catch (error) {
    return {
      sent: false,
      configured: true,
      notice: error instanceof Error ? error.message : "Failed to dispatch email",
    };
  }
}

export function buildSupplierInvitationEmail(params: {
  organizationName: string;
  companyName: string;
  portalUrl: string;
  requiredDocuments: string[];
}): string {
  const docList = params.requiredDocuments
    .map((d) => `<li style="margin:4px 0;color:#172033;">${escapeHtml(d)}</li>`)
    .join("");
  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#F7F8FC;padding:32px;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6E9F0;border-radius:12px;padding:32px;">
        <div style="font-size:18px;font-weight:700;color:#14213D;margin-bottom:16px;">${APP_NAME}</div>
        <h1 style="font-size:20px;color:#172033;margin:0 0 12px;">You're invited to onboard with ${escapeHtml(params.organizationName)}</h1>
        <p style="font-size:14px;line-height:1.6;color:#727B8D;">Hello ${escapeHtml(params.companyName)}, please complete your supplier registration and upload the requested compliance documents using the secure portal link below.</p>
        <ul style="font-size:13px;padding-left:20px;margin:16px 0;">${docList}</ul>
        <a href="${escapeHtml(params.portalUrl)}" style="display:inline-block;background:#625BFF;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 20px;border-radius:8px;margin-top:8px;">Open Supplier Portal</a>
        <p style="font-size:12px;color:#727B8D;margin-top:24px;">If you weren't expecting this invitation, you can safely ignore this message.</p>
      </div>
    </div>
  `;
}

export function buildExpiryAlertEmail(params: {
  supplierName: string;
  documentName: string;
  daysRemaining: number;
  dashboardUrl: string;
}): string {
  const headline =
    params.daysRemaining <= 0
      ? `Document expired: ${params.documentName}`
      : `Document expiring in ${params.daysRemaining} day(s): ${params.documentName}`;
  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#F7F8FC;padding:32px;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6E9F0;border-radius:12px;padding:32px;">
        <div style="font-size:18px;font-weight:700;color:#14213D;margin-bottom:16px;">${APP_NAME} Compliance Alert</div>
        <h1 style="font-size:19px;color:#172033;margin:0 0 12px;">${escapeHtml(headline)}</h1>
        <p style="font-size:14px;line-height:1.6;color:#727B8D;">Supplier: <strong>${escapeHtml(params.supplierName)}</strong>. Please request an updated document to maintain supplier compliance.</p>
        <a href="${escapeHtml(params.dashboardUrl)}" style="display:inline-block;background:#14213D;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:11px 18px;border-radius:8px;margin-top:12px;">Review in ${APP_NAME}</a>
      </div>
    </div>
  `;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
