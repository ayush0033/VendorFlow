import { NextResponse } from "next/server";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { hashToken, timingSafeTokenEqual } from "@/lib/security/tokens";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { portalSubmissionSchema } from "@/lib/validation/schemas";
import {
  decryptRecord,
  encryptRecord,
  encryptSensitiveField,
} from "@/lib/security/encryption";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`portal-get:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const { token } = await context.params;
  const targetHash = hashToken(token);
  const store = readStore();
  const inv = store.invitations.find((i) => timingSafeTokenEqual(i.tokenHash, targetHash));

  if (!inv) {
    return NextResponse.json({ error: "Invitation link is invalid or has expired." }, { status: 404 });
  }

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
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const { token } = await context.params;
  const targetHash = hashToken(token);
  const body = await request.json().catch(() => ({}));

  // Save draft progress
  if (body.mode === "draft" && body.draft && typeof body.draft === "object") {
    const saved = mutateStore((store) => {
      const inv = store.invitations.find((i) => timingSafeTokenEqual(i.tokenHash, targetHash));
      if (!inv || inv.status === "revoked" || new Date(inv.expiresAt).getTime() < Date.now()) {
        return null;
      }
      const cleanDraft: Record<string, string> = {};
      for (const [k, v] of Object.entries(body.draft as Record<string, unknown>)) {
        if (typeof v === "string") cleanDraft[k] = v.slice(0, 1200);
      }
      inv.draftPayload = encryptRecord(cleanDraft);
      if (inv.status === "pending") inv.status = "in_progress";
      inv.updatedAt = new Date().toISOString();
      return inv;
    });
    if (!saved) {
      return NextResponse.json({ error: "Invitation not found or expired" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, status: saved.status });
  }

  // Final submission
  const parsed = portalSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please complete all required fields" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const result = mutateStore((store) => {
    const inv = store.invitations.find((i) => timingSafeTokenEqual(i.tokenHash, targetHash));
    if (!inv || inv.status === "revoked" || new Date(inv.expiresAt).getTime() < Date.now()) {
      return null;
    }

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
        contacts: [
          {
            name: data.primaryContact,
            role: "Primary Contact",
            email: data.contactEmail,
            phone: data.contactPhone,
            isPrimary: true,
          },
        ],
        notes: [],
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      };
      store.suppliers.unshift(supplier);
    } else {
      Object.assign(supplier, {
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
        categoryName: data.businessCategory,
        status: "submitted",
        description: data.description,
        updatedAt: now,
      });
    }

    // Record submitted document metadata
    if (data.documents && data.documents.length > 0) {
      for (const doc of data.documents) {
        store.documents.unshift({
          id: makeId("doc"),
          organizationId: inv.organizationId,
          supplierId: supplier.id,
          supplierName: supplier.companyName,
          name: doc.name,
          category: doc.category,
          fileName: doc.fileName,
          storagePath: `${inv.organizationId}/${supplier.id}/${doc.fileName}`,
          mimeType: "application/pdf",
          fileSize: 0,
          version: 1,
          status: "pending_review",
          uploadedBy: "Supplier Portal",
          expirationDate: doc.expirationDate || null,
          lastReminderDaysSent: [],
          notes: "Submitted via public supplier onboarding portal",
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    inv.supplierId = supplier.id;
    inv.status = "submitted";
    inv.submittedAt = now;
    inv.updatedAt = now;
    inv.draftPayload = null;

    // Create automatic approval request for review
    store.approvals.unshift({
      id: makeId("apr"),
      organizationId: inv.organizationId,
      supplierId: supplier.id,
      supplierName: supplier.companyName,
      documentId: null,
      documentName: null,
      type: "new_supplier",
      title: `Review onboarding submission: ${supplier.companyName}`,
      description: `Submitted via secure supplier onboarding portal by ${data.primaryContact}.`,
      status: "pending",
      requestedBy: "supplier-portal",
      requestedByName: `${data.primaryContact} (Supplier)`,
      assignedReviewerId: null,
      assignedReviewerName: "Unassigned Reviewer",
      events: [
        {
          id: makeId("ev"),
          approvalId: "",
          actorId: "supplier-portal",
          actorName: data.primaryContact,
          action: "created",
          comment: "Supplier completed registration form and uploaded requested documents.",
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    });

    store.notifications.unshift({
      id: makeId("ntf"),
      organizationId: inv.organizationId,
      userId: null,
      type: "new_supplier_registration",
      title: "New Supplier Onboarding Submitted",
      message: `${supplier.companyName} submitted their onboarding profile for review.`,
      link: `/app/suppliers/${supplier.id}`,
      isRead: false,
      createdAt: now,
    });

    return { supplierId: supplier.id, companyName: supplier.companyName };
  });

  if (!result) {
    return NextResponse.json({ error: "Invitation invalid or expired" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, submitted: result }, { status: 201 });
}
