import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { categoryCreateSchema } from "@/lib/validation/schemas";
import { assertOrganizationAccess, hasPermission } from "@/lib/security/rbac";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
