import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { categoryCreateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 500 });

    const [{ data: cats }, { data: sups }] = await Promise.all([
      supabase.from("supplier_categories").select("*").eq("organization_id", session.activeOrganizationId).order("name"),
      supabase.from("suppliers").select("category_id").eq("organization_id", session.activeOrganizationId).eq("is_archived", false),
    ]);

    const counts: Record<string, number> = {};
    (sups ?? []).forEach((s) => {
      if (s.category_id) counts[s.category_id] = (counts[s.category_id] ?? 0) + 1;
    });

    return NextResponse.json({
      categories: (cats ?? []).map((c) => ({
        id: c.id,
        organizationId: c.organization_id,
        name: c.name,
        description: c.description,
        color: c.color,
        createdAt: c.created_at,
        supplierCount: counts[c.id] ?? 0,
      })),
    });
  }

  const store = readStore();
  const categories = store.categories
    .filter((c) => c.organizationId === session.activeOrganizationId)
    .map((c) => ({
      ...c,
      supplierCount: store.suppliers.filter(
        (s) => s.organizationId === session.activeOrganizationId && s.categoryId === c.id && !s.isArchived
      ).length,
    }));

  return NextResponse.json({ categories });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "category:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = categoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase!
      .from("supplier_categories")
      .insert({
        organization_id: session.activeOrganizationId,
        name: parsed.data.name,
        description: parsed.data.description,
        color: parsed.data.color,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "Failed to create category" }, { status: 400 });
    }
    return NextResponse.json(
      {
        category: {
          id: data.id,
          organizationId: data.organization_id,
          name: data.name,
          description: data.description,
          color: data.color,
          createdAt: data.created_at,
        },
      },
      { status: 201 }
    );
  }

  const category = mutateStore((store) => {
    const created = {
      id: makeId("cat"),
      organizationId: session.activeOrganizationId,
      name: parsed.data.name,
      description: parsed.data.description,
      color: parsed.data.color,
      createdAt: new Date().toISOString(),
    };
    store.categories.push(created);
    return created;
  });

  return NextResponse.json({ category }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "category:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase!
      .from("supplier_categories")
      .delete()
      .eq("id", id)
      .eq("organization_id", session.activeOrganizationId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  const ok = mutateStore((store) => {
    const idx = store.categories.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    if (!assertOrganizationAccess(session.activeOrganizationId, store.categories[idx].organizationId)) {
      return false;
    }
    store.categories.splice(idx, 1);
    return true;
  });

  if (!ok) return NextResponse.json({ error: "Category not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
