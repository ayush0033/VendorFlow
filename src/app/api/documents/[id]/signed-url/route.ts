import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore } from "@/lib/data/store";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "document:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: doc } = await supabase!
      .from("supplier_documents")
      .select("id, storage_path, file_name, organization_id")
      .eq("id", id)
      .eq("organization_id", session.activeOrganizationId)
      .maybeSingle();

    if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 404 });

    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ error: "Storage signer unavailable" }, { status: 500 });

    const { data, error } = await admin.storage
      .from("supplier-documents")
      .createSignedUrl(doc.storage_path, 120);

    if (error || !data) {
      return NextResponse.json({ error: "Unable to sign document URL" }, { status: 500 });
    }
    return NextResponse.json({ signedUrl: data.signedUrl, expiresInSeconds: 120, privateBucket: true });
  }

  const store = readStore();
  const doc = store.documents.find((d) => d.id === id);
  if (!doc || !assertOrganizationAccess(session.activeOrganizationId, doc.organizationId)) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json({
    signedUrl: null,
    expiresInSeconds: 120,
    privateBucket: true,
    demoNotice:
      "Private Supabase Storage is not connected yet. Add Supabase credentials in your hosting environment variables to issue live short-lived signed URLs from the private supplier-documents bucket.",
    storagePath: doc.storagePath,
    fileName: doc.fileName,
  });
}
