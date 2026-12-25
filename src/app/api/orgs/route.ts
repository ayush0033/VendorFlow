import { NextResponse } from "next/server";
import { getServerSessionContext, ACTIVE_ORG_COOKIE } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { organizationUpdateSchema } from "@/lib/validation/schemas";
import { hasPermission } from "@/lib/security/rbac";
import { slugify } from "@/lib/utils";

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = readStore();
  const myMemberships = store.members.filter(
    (m) => m.userId === session.userId && m.status === "active"
  );
  const orgIds = new Set(myMemberships.map((m) => m.organizationId));
  const organizations = store.organizations.filter((o) => orgIds.has(o.id));
  const activeOrganization =
    organizations.find((o) => o.id === session.activeOrganizationId) ?? organizations[0] ?? null;

  return NextResponse.json({
    organizations,
    activeOrganization,
    role: session.role,
    isMasterAdmin: session.isMasterAdmin,
    isDemo: session.isDemo,
    user: {
      id: session.userId,
      email: session.email,
      fullName: session.fullName,
    },
  });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));

  // Switch active organization
  if (body.action === "switch" && typeof body.organizationId === "string") {
    const store = readStore();
    const isMember = store.members.some(
      (m) =>
        m.organizationId === body.organizationId &&
        m.userId === session.userId &&
        m.status === "active"
    );
    if (!isMember) {
      return NextResponse.json({ error: "Forbidden: not a member of that organization" }, { status: 403 });
    }
    const res = NextResponse.json({ ok: true, activeOrganizationId: body.organizationId });
    res.cookies.set(ACTIVE_ORG_COOKIE, body.organizationId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  // Create new organization
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2) {
    return NextResponse.json({ error: "Organization name must be at least 2 characters" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const orgId = makeId("org");

  const org = mutateStore((store) => {
    const created = {
      id: orgId,
      name,
      slug: `${slugify(name)}-${orgId.slice(-4)}`,
      industry: typeof body.industry === "string" ? body.industry : "General",
      country: typeof body.country === "string" ? body.country : "United States",
      website: null,
      description: null,
      requireDualApproval: false,
      blockSelfApproval: true,
      expiryReminderDays: [30, 14, 7, 0],
      isDemo: session.isDemo,
      createdAt: now,
      updatedAt: now,
    };
    store.organizations.push(created);
    store.members.push({
      id: makeId("mem"),
      organizationId: orgId,
      userId: session.userId,
      email: session.email,
      fullName: session.fullName,
      role: "org_owner",
      status: "active",
      invitedBy: null,
      createdAt: now,
      updatedAt: now,
    });
    store.auditLogs.unshift({
      id: makeId("aud"),
      organizationId: orgId,
      actorId: session.userId,
      actorEmail: session.email,
      scope: "organization",
      action: "organization.created",
      targetType: "organization",
      targetId: orgId,
      metadata: { name },
      createdAt: now,
    });
    return created;
  });

  const res = NextResponse.json({ organization: org }, { status: 201 });
  res.cookies.set(ACTIVE_ORG_COOKIE, org.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export async function PATCH(request: Request) {
  const session = await getServerSessionContext();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(session.role, "org:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = organizationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  }

  const updated = mutateStore((store) => {
    const org = store.organizations.find((o) => o.id === session.activeOrganizationId);
    if (!org) return null;
    org.name = parsed.data.name;
    org.industry = parsed.data.industry;
    org.country = parsed.data.country;
    org.website = parsed.data.website || null;
    org.description = parsed.data.description || null;
    if (typeof parsed.data.requireDualApproval === "boolean") {
      org.requireDualApproval = parsed.data.requireDualApproval;
    }
    if (typeof parsed.data.blockSelfApproval === "boolean") {
      org.blockSelfApproval = parsed.data.blockSelfApproval;
    }
    if (parsed.data.expiryReminderDays) {
      org.expiryReminderDays = parsed.data.expiryReminderDays;
    }
    org.updatedAt = new Date().toISOString();
    return org;
  });

  if (!updated) {
    return NextResponse.json({ error: "Organization not found" }, { status: 404 });
  }

  return NextResponse.json({ organization: updated });
}
