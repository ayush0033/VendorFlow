import { NextResponse } from "next/server";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { hashToken, timingSafeTokenEqual } from "@/lib/security/tokens";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { portalSubmissionSchema } from "@/lib/validation/schemas";
import { decryptRecord, encryptRecord, encryptSensitiveField } from "@/lib/security/encryption";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`portal-get:${ip}`, 30, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });

  const { token } = await context.params;
  const targetHash = hashToken(token);

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const { data: inv } = await admin!
      .from("supplier_invitations")
      .select("id, company_name, email, required_documents, status, draft_payload, expires_at, organization_id, organizations(name)")
      .eq("token_hash", targetHash)
      .maybeSingle();

    if (!inv) return NextResponse.json({ error: "Invitation link is invalid or has expired." }, { status: 404 });
    if (inv.status === "revoked" || new Date(inv.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "This onboarding invitation has expired." }, { status: 410 });
    }
    return NextResponse.json({
      invitation: {
        id: inv.id,
        companyName: inv.company_name,
        email: inv.email,
        requiredDocuments: inv.required_documents ?? [],
        status: inv.status,
        draftPayload: decryptRecord(inv.draft_payload as Record<string, string> | null),
        expiresAt: inv.expires_at,
        organizationName: (inv.organizations as { name?: string } | null)?.name ?? "Organization",
      },
    });
  }

  const store = readStore();
  const inv = store.invitations.find((i) => timingSafeTokenEqual(i.tokenHash, targetHash));
  if (!inv) return NextResponse.json({ error: "Invitation link is invalid or has expired." }, { status: 404 });
  if (inv.status === "revoked" || new Date(inv.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "This onboarding invitation has expired." }, { status: 410 });
  }
  const org = store.organizations.find((o) => o.id === inv.organizationId);
  return NextResponse.json({
    invitation: {
      id: inv.id,
      companyName: inv.companyName,
      email: inv.email,
      requiredDocuments: inv.requiredDocuments,
      status: inv.status,
      draftPayload: decryptRecord(inv.draftPayload),
      expiresAt: inv.expiresAt,
      organizationName: org?.name ?? "Organization",
    },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`portal-post:${ip}`, 15, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });

  const { token } = await context.params;
  const targetHash = hashToken(token);
  const body = await request.json().catch(() => ({}));

  if (body.mode === "draft" && body.draft && typeof body.draft === "object") {
    const cleanDraft: Record<string, string> = {};
    for (const [k, v] of Object.entries(body.draft as Record<string, unknown>)) {
      if (typeof v === "string") cleanDraft[k] = v.slice(0, 1200);
    }

    if (isSupabaseConfigured()) {
      const admin = createSupabaseAdminClient();
      const { data: inv } = await admin!
        .from("supplier_invitations")
        .select("id, status, expires_at")
        .eq("token_hash", targetHash)
        .maybeSingle();
      if (!inv || inv.status === "revoked" || new Date(inv.expires_at).getTime() < Date.now()) {
        return NextResponse.json({ error: "Invitation not found or expired" }, { status: 404 });
      }
      const nextStatus = inv.status === "pending" ? "in_progress" : inv.status;
      await admin!.from("supplier_invitations").update({ draft_payload: encryptRecord(cleanDraft), status: nextStatus }).eq("id", inv.id);
      return NextResponse.json({ ok: true, status: nextStatus });
    }

    const saved = mutateStore((store) => {
      const inv = store.invitations.find((i) => timingSafeTokenEqual(i.tokenHash, targetHash));
      if (!inv || inv.status === "revoked" || new Date(inv.expiresAt).getTime() < Date.now()) return null;
      inv.draftPayload = encryptRecord(cleanDraft);
      if (inv.status === "pending") inv.status = "in_progress";
      inv.updatedAt = new Date().toISOString();
      return inv;
    });
    if (!saved) return NextResponse.json({ error: "Invitation not found or expired" }, { status: 404 });
    return NextResponse.json({ ok: true, status: saved.status });
  }

  const parsed = portalSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please complete all required fields" }, { status: 400 });
  }
  const data = parsed.data;

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const { data: inv } = await admin!
      .from("supplier_invitations")
      .select("*")
      .eq("token_hash", targetHash)
      .maybeSingle();
    if (!inv || inv.status === "revoked" || new Date(inv.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "Invitation invalid or expired" }, { status: 404 });
    }

    const { data: sup, error: supErr } = await admin!
      .from("suppliers")
      .insert({
        organization_id: inv.organization_id,
        name: data.primaryContact,
        company_name: data.companyName,
        legal_business_name: data.legalBusinessName,
        registration_number: encryptSensitiveField(data.registrationNumber),
        tax_reference: encryptSensitiveField(data.taxReference || null),
        email: data.contactEmail,
        phone: data.contactPhone,
        website: data.website || null,
        country: data.country,
        address: data.businessAddress,
        status: "submitted",
        description: data.description,
        contacts: [{ name: data.primaryContact, role: "Primary Contact", email: data.contactEmail, phone: data.contactPhone, isPrimary: true }],
      })
      .select("id, company_name")
      .single();

    if (supErr || !sup) return NextResponse.json({ error: supErr?.message ?? "Submission failed" }, { status: 500 });

    if (data.documents?.length) {
      await admin!.from("supplier_documents").insert(
        data.documents.map((doc) => ({
          organization_id: inv.organization_id,
          supplier_id: sup.id,
          name: doc.name,
          category: doc.category,
          file_name: doc.fileName,
          storage_path: `${inv.organization_id}/${sup.id}/${Date.now()}-${doc.fileName}`,
          mime_type: "application/pdf",
          file_size: 0,
          status: "pending_review",
          expiration_date: doc.expirationDate || null,
          notes: "Submitted via public supplier onboarding portal",
        }))
      );
    }

    await admin!.from("supplier_invitations").update({
      supplier_id: sup.id,
      status: "submitted",
      submitted_at: new Date().toISOString(),
      draft_payload: null,
    }).eq("id", inv.id);

    await admin!.from("approval_requests").insert({
      organization_id: inv.organization_id,
      supplier_id: sup.id,
      type: "new_supplier",
      title: `Review onboarding submission: ${sup.company_name}`,
      description: `Submitted via secure supplier portal by ${data.primaryContact}.`,
      status: "pending",
    });

    await admin!.from("notifications").insert({
      organization_id: inv.organization_id,
      type: "new_supplier_registration",
      title: "New Supplier Onboarding Submitted",
      message: `${sup.company_name} submitted their onboarding profile for review.`,
      link: `/app/suppliers/${sup.id}`,
    });

    return NextResponse.json({ ok: true, submitted: { supplierId: sup.id, companyName: sup.company_name } }, { status: 201 });
  }

  const result = mutateStore((store) => {
    const inv = store.invitations.find((i) => timingSafeTokenEqual(i.tokenHash, targetHash));
    if (!inv || inv.status === "revoked" || new Date(inv.expiresAt).getTime() < Date.now()) return null;

    const now = new Date().toISOString();
    const supplierId = inv.supplierId ?? makeId("sup");
    let supplier = store.suppliers.find((s) => s.id === supplierId);
    if (!supplier) {
      supplier = {
        id: supplierId,
        organizationId: inv.organizationId,
        name: data.primaryContact,
        companyName: data.companyName,
        legalBusinessName: data.legalBusinessName,
        registrationNumber: encryptSensitiveField(data.registrationNumber),
        taxReference: encryptSensitiveField(data.taxReference || null),
        email: data.contactEmail,
        phone: data.contactPhone,
        website: data.website || null,
        country: data.country,
        address: data.businessAddress,
        categoryId: null,
        categoryName: data.businessCategory,
        status: "submitted",
        description: data.description,
        contacts: [{ name: data.primaryContact, role: "Primary Contact", email: data.contactEmail, phone: data.contactPhone, isPrimary: true }],
        notes: [],
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      };
      store.suppliers.unshift(supplier);
    }
    inv.supplierId = supplier.id;
    inv.status = "submitted";
    inv.submittedAt = now;
    inv.updatedAt = now;
    inv.draftPayload = null;
    return { supplierId: supplier.id, companyName: supplier.companyName };
  });

  if (!result) return NextResponse.json({ error: "Invitation invalid or expired" }, { status: 404 });
  return NextResponse.json({ ok: true, submitted: result }, { status: 201 });
}
