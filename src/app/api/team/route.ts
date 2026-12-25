import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { teamInviteSchema } from "@/lib/validation/schemas";
import { hasPermission } from "@/lib/security/rbac";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const store = readStore();
  const members = store.members.filter((m) => m.organizationId === session.activeOrganizationId);
  return NextResponse.json({ members });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "team:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = teamInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid invite" }, { status: 400 });
  }

  const created = mutateStore((store) => {
    const exists = store.members.some(
      (m) =>
        m.organizationId === session.activeOrganizationId &&
        m.email.toLowerCase() === parsed.data.email.toLowerCase()
    );
    if (exists) return null;

    const now = new Date().toISOString();
    const member = {
      id: makeId("mem"),
      organizationId: session.activeOrganizationId,
      userId: makeId("usr"),
      email: parsed.data.email.toLowerCase(),
      fullName: parsed.data.fullName,
      role: parsed.data.role,
      status: "invited" as const,
      invitedBy: session.userId,
      createdAt: now,
      updatedAt: now,
    };
    store.members.push(member);
    store.notifications.unshift({
      id: makeId("ntf"),
      organizationId: session.activeOrganizationId,
      userId: null,
      type: "team_invitation",
      title: "Team Member Invited",
      message: `${member.fullName} (${member.email}) was invited as ${member.role.replace("_", " ")}.`,
      link: "/app/team",
      isRead: false,
      createdAt: now,
    });
    return member;
  });

  if (!created) {
    return NextResponse.json({ error: "This email is already in your organization." }, { status: 409 });
  }

  return NextResponse.json({ member: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "team:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : "";
  const role = body.role;
  if (!id || !["org_admin", "procurement_manager", "employee", "supplier"].includes(role)) {
    return NextResponse.json({ error: "Invalid role update" }, { status: 400 });
  }

  const updated = mutateStore((store) => {
    const member = store.members.find(
      (m) => m.id === id && m.organizationId === session.activeOrganizationId
    );
    if (!member || member.role === "org_owner") return null;
    member.role = role;
    member.updatedAt = new Date().toISOString();
    return member;
  });

  if (!updated) return NextResponse.json({ error: "Member not found or cannot change owner role" }, { status: 404 });
  return NextResponse.json({ member: updated });
}
