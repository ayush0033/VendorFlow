import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore } from "@/lib/data/store";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Generates short-lived signed URLs for private supplier documents.
 * Strictly enforces tenant isolation and role authorization before signing.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "document:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const store = readStore();
  const doc = store.documents.find((d) => d.id === id);

  if (!doc || !assertOrganizationAccess(session.activeOrganizationId, doc.organizationId)) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin.storage
      .from("supplier-documents")
      .createSignedUrl(doc.storagePath, 120);

    if (error || !data) {
      return NextResponse.json({ error: "Unable to sign document URL" }, { status: 500 });
    }
    return NextResponse.json({
      signedUrl: data.signedUrl,
      expiresInSeconds: 120,
      privateBucket: true,
    });
  }

  // Honest response in demo mode where private Supabase bucket isn't attached
  return NextResponse.json({
    signedUrl: null,
    expiresInSeconds: 120,
    privateBucket: true,
    demoNotice:
      "Private Supabase Storage is not connected in local Demo Mode. Connect Supabase credentials in .env.local to issue live short-lived signed URLs from the private supplier-documents bucket.",
    storagePath: doc.storagePath,
    fileName: doc.fileName,
  });
}
