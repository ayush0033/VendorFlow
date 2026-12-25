import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session || !session.isMasterAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const [{ data: users }, { data: members }, { data: orgs }] = await Promise.all([
      admin!.from("user_profiles").select("id, full_name, email, status, email_verified, is_master_admin, last_active_at, created_at").order("created_at", { ascending: false }),
      admin!.from("organization_members").select("user_id, organization_id, role, status"),
      admin!.from("organizations").select("id, name"),
    ]);

    return NextResponse.json({
      users: (users ?? []).map((u) => ({
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        status: u.status,
        emailVerified: u.email_verified,
        isMasterAdmin: u.is_master_admin,
        lastActiveAt: u.last_active_at,
        createdAt: u.created_at,
        memberships: (members ?? [])
          .filter((m) => m.user_id === u.id)
          .map((m) => ({
            organizationName: (orgs ?? []).find((o) => o.id === m.organization_id)?.name ?? "Workspace",
            role: m.role,
            status: m.status,
          })),
      })),
    });
  }

  const store = readStore();
  const users = store.users.map((u) => {
    const memberships = store.members
      .filter((m) => m.userId === u.id)
      .map((m) => {
        const org = store.organizations.find((o) => o.id === m.organizationId);
        return { organizationName: org?.name ?? "Unknown", role: m.role, status: m.status };
      });
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      status: u.status,
      emailVerified: u.emailVerified,
      isMasterAdmin: u.isMasterAdmin,
      lastActiveAt: u.lastActiveAt,
      createdAt: u.createdAt,
      memberships,
    };
  });

  return NextResponse.json({ users });
}

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session || !session.isMasterAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const userId = typeof body.userId === "string" ? body.userId : "";
  const status = body.status;
  if (!userId || !["active", "suspended"].includes(status)) {
    return NextResponse.json({ error: "Invalid user status update" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin!
      .from("user_profiles")
      .update({ status })
      .eq("id", userId)
      .eq("is_master_admin", false)
      .select("id, email, status")
      .maybeSingle();

    if (error || !data) return NextResponse.json({ error: "User not found or protected" }, { status: 404 });

    await admin!.from("audit_logs").insert({
      organization_id: null,
      actor_id: session.userId,
      actor_email: session.email,
      scope: "master_admin",
      action: status === "suspended" ? "user.suspended" : "user.reactivated",
      target_type: "user_profile",
      target_id: data.id,
      metadata: { email: data.email },
    });
    return NextResponse.json({ user: data });
  }

  const updated = mutateStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user || user.isMasterAdmin) return null;
    user.status = status;
    user.updatedAt = new Date().toISOString();
    store.auditLogs.unshift({
      id: makeId("aud"),
      organizationId: null,
      actorId: session.userId,
      actorEmail: session.email,
      scope: "master_admin",
      action: status === "suspended" ? "user.suspended" : "user.reactivated",
      targetType: "user_profile",
      targetId: user.id,
      metadata: { email: user.email },
      createdAt: user.updatedAt,
    });
    return user;
  });

  if (!updated) return NextResponse.json({ error: "User not found or protected" }, { status: 404 });
  return NextResponse.json({ user: updated });
}
