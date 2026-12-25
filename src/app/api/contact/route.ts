import { NextResponse } from "next/server";
import { mutateStore, makeId } from "@/lib/data/store";
import { contactFormSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sendTransactionalEmail } from "@/lib/email/resend";
import { CONTACT_EMAIL } from "@/lib/constants";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`contact:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many submissions. Please try again shortly." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = contactFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your form details." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const saved = mutateStore((store) => {
    const entry = {
      id: makeId("cnt"),
      category: data.category,
      name: data.name,
      email: data.email,
      company: data.company || "",
      subject: data.subject,
      message: data.message,
      createdAt: new Date().toISOString(),
    };
    store.contactSubmissions.unshift(entry);
    return entry;
  });

  const emailResult = await sendTransactionalEmail({
    to: CONTACT_EMAIL,
    replyTo: data.email,
    subject: `[VendorFlow ${data.category.replace("_", " ")}] ${data.subject}`,
    html: `<p><strong>From:</strong> ${data.name} (${data.email})</p><p><strong>Company:</strong> ${data.company || "—"}</p><p><strong>Message:</strong></p><p>${data.message.replace(/\n/g, "<br/>")}</p>`,
  });

  return NextResponse.json({
    ok: true,
    submissionId: saved.id,
    emailSent: emailResult.sent,
    emailConfigured: emailResult.configured,
    notice: emailResult.configured
      ? undefined
      : `Saved locally. Configure Resend in .env.local to forward inquiries directly to ${CONTACT_EMAIL}.`,
  });
}
