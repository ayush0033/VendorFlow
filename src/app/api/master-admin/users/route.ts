import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session || !session.isMasterAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const store = readStore();
  // Explicitly project safe fields only — never expose secrets, tokens, or private supplier docs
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

  if (!updated) {
    return NextResponse.json({ error: "User not found or protected" }, { status: 404 });
  }

  return NextResponse.json({ user: updated });
}
