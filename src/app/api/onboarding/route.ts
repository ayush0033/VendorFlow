import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { invitationCreateSchema } from "@/lib/validation/schemas";
import { hasPermission } from "@/lib/security/rbac";
import { generateSecureToken } from "@/lib/security/tokens";
import { buildSupplierInvitationEmail, sendTransactionalEmail } from "@/lib/email/resend";
import { DOCUMENT_CATEGORY_LABELS } from "@/lib/constants";
import { getAppUrl, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: rows } = await supabase!
      .from("supplier_invitations")
      .select("id, organization_id, supplier_id, email, company_name, required_documents, status, expires_at, sent_at, submitted_at, created_at")
      .eq("organization_id", session.activeOrganizationId)
      .order("created_at", { ascending: false });

    return NextResponse.json({
      invitations: (rows ?? []).map((r) => ({
        id: r.id,
        email: r.email,
        companyName: r.company_name,
        requiredDocuments: r.required_documents ?? [],
        status: r.status,
        expiresAt: r.expires_at,
        sentAt: r.sent_at,
        submittedAt: r.submitted_at,
      })),
    });
  }

  const store = readStore();
  const invitations = store.invitations
    .filter((i) => i.organizationId === session.activeOrganizationId)
    .map(({ tokenHash: _hash, ...safe }) => safe)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json({ invitations });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "onboarding:invite")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = invitationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid invitation" }, { status: 400 });
  }

  const { raw, hash } = generateSecureToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000);
  const portalUrl = `${getAppUrl()}/portal/${raw}`;

  let orgName = "VendorFlow Workspace";
  let safeInvite: Record<string, unknown> = {};

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [{ data: org }, { data: inv, error }] = await Promise.all([
      supabase!.from("organizations").select("name").eq("id", session.activeOrganizationId).maybeSingle(),
      supabase!
        .from("supplier_invitations")
        .insert({
          organization_id: session.activeOrganizationId,
          email: parsed.data.email,
          company_name: parsed.data.companyName,
          token_hash: hash,
          required_documents: parsed.data.requiredDocuments,
          status: "pending",
          expires_at: expiresAt.toISOString(),
          created_by: session.userId,
        })
        .select("id, email, company_name, required_documents, status, expires_at, sent_at")
        .single(),
    ]);

    if (error || !inv) return NextResponse.json({ error: error?.message ?? "Invitation failed" }, { status: 400 });
    orgName = org?.name ?? orgName;
    safeInvite = {
      id: inv.id,
      email: inv.email,
      companyName: inv.company_name,
      requiredDocuments: inv.required_documents,
      status: inv.status,
      expiresAt: inv.expires_at,
      sentAt: inv.sent_at,
    };
  } else {
    const created = mutateStore((store) => {
      const org = store.organizations.find((o) => o.id === session.activeOrganizationId);
      const inv = {
        id: makeId("inv"),
        organizationId: session.activeOrganizationId,
        supplierId: null,
        email: parsed.data.email,
        companyName: parsed.data.companyName,
        tokenHash: hash,
        previewToken: session.isDemo ? raw : undefined,
        requiredDocuments: parsed.data.requiredDocuments,
        status: "pending" as const,
        draftPayload: null,
        expiresAt: expiresAt.toISOString(),
        sentAt: now.toISOString(),
        submittedAt: null,
        createdBy: session.userId,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      store.invitations.unshift(inv);
      return { inv, orgName: org?.name ?? "VendorFlow Workspace" };
    });
    orgName = created.orgName;
    const { tokenHash: _hash, ...rest } = created.inv;
    safeInvite = rest;
  }

  const emailResult = await sendTransactionalEmail({
    to: parsed.data.email,
    subject: `Supplier Onboarding Invitation from ${orgName}`,
    html: buildSupplierInvitationEmail({
      organizationName: orgName,
      companyName: parsed.data.companyName,
      portalUrl,
      requiredDocuments: parsed.data.requiredDocuments.map((d) => DOCUMENT_CATEGORY_LABELS[d]),
    }),
  });

  return NextResponse.json({ invitation: safeInvite, portalUrl, emailDelivery: emailResult }, { status: 201 });
}
