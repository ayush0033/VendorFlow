import { NextResponse } from "next/server";
import { getServerSessionContext, ACTIVE_ORG_COOKIE } from "@/lib/auth/session";
import { readStore, mutateStore, makeId } from "@/lib/data/store";
import { organizationUpdateSchema } from "@/lib/validation/schemas";
import { hasPermission } from "@/lib/security/rbac";
import { slugify } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ensureSupabaseUserBootstrapped } from "@/lib/supabase/bootstrap";

function mapOrgRow(o: Record<string, unknown>) {
  return {
    id: String(o.id),
    name: String(o.name),
    slug: String(o.slug),
    industry: String(o.industry ?? "General"),
    country: String(o.country ?? "United States"),
    website: (o.website as string | null) ?? null,
    description: (o.description as string | null) ?? null,
    requireDualApproval: Boolean(o.require_dual_approval),
    blockSelfApproval: Boolean(o.block_self_approval ?? true),
    expiryReminderDays: Array.isArray(o.expiry_reminder_days) ? (o.expiry_reminder_days as number[]) : [30, 14, 7, 0],
    createdAt: String(o.created_at),
    updatedAt: String(o.updated_at),
  };
}

export async function GET() {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 500 });

    if (!session.activeOrganizationId) {
      await ensureSupabaseUserBootstrapped({
        userId: session.userId,
        email: session.email,
        fullName: session.fullName,
      });
    }

    const { data: memberships } = await supabase
      .from("organization_members")
      .select("organization_id, role, organizations(*)")
      .eq("user_id", session.userId)
      .eq("status", "active");

    const organizations = (memberships ?? [])
      .map((m) => (m.organizations ? mapOrgRow(m.organizations as unknown as Record<string, unknown>) : null))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));

    const activeOrganization =
      organizations.find((o) => o.id === session.activeOrganizationId) ?? organizations[0] ?? null;

    return NextResponse.json({
      organizations,
      activeOrganization,
      role: session.role,
      isMasterAdmin: session.isMasterAdmin,
      isDemo: false,
      user: { id: session.userId, email: session.email, fullName: session.fullName },
    });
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
    user: { id: session.userId, email: session.email, fullName: session.fullName },
  });
}

export async function POST(request: Request) {
  const session = await getServerSessionContext();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));

  if (body.action === "switch" && typeof body.organizationId === "string") {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { data: membership } = await supabase!
        .from("organization_members")
        .select("id")
        .eq("organization_id", body.organizationId)
        .eq("user_id", session.userId)
        .eq("status", "active")
        .maybeSingle();
      if (!membership) {
        return NextResponse.json({ error: "Forbidden: not a member of that organization" }, { status: 403 });
      }
    } else {
      const store = readStore();
      const isMember = store.members.some(
        (m) => m.organizationId === body.organizationId && m.userId === session.userId && m.status === "active"
      );
      if (!isMember) {
        return NextResponse.json({ error: "Forbidden: not a member of that organization" }, { status: 403 });
      }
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2) {
    return NextResponse.json({ error: "Organization name must be at least 2 characters" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ error: "Database admin client unavailable" }, { status: 500 });

    const { data: orgRow, error } = await admin
      .from("organizations")
      .insert({
        name,
        slug: `${slugify(name)}-${Date.now().toString(36)}`,
        industry: typeof body.industry === "string" ? body.industry : "General",
        country: typeof body.country === "string" ? body.country : "United States",
      })
      .select("*")
      .single();

    if (error || !orgRow) {
      return NextResponse.json({ error: error?.message ?? "Failed to create organization" }, { status: 500 });
    }

    await admin.from("organization_members").insert({
      organization_id: orgRow.id,
      user_id: session.userId,
      email: session.email,
      full_name: session.fullName,
      role: "org_owner",
      status: "active",
    });

    await admin.from("audit_logs").insert({
      organization_id: orgRow.id,
      actor_id: session.userId,
      actor_email: session.email,
      scope: "organization",
      action: "organization.created",
      target_type: "organization",
      target_id: orgRow.id,
      metadata: { name },
    });

    const res = NextResponse.json({ organization: mapOrgRow(orgRow) }, { status: 201 });
    res.cookies.set(ACTIVE_ORG_COOKIE, String(orgRow.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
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
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.role, "org:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = organizationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "Database unavailable" }, { status: 500 });

    const { data, error } = await supabase
      .from("organizations")
      .update({
        name: parsed.data.name,
        industry: parsed.data.industry,
        country: parsed.data.country,
        website: parsed.data.website || null,
        description: parsed.data.description || null,
        ...(typeof parsed.data.requireDualApproval === "boolean"
          ? { require_dual_approval: parsed.data.requireDualApproval }
          : {}),
        ...(typeof parsed.data.blockSelfApproval === "boolean"
          ? { block_self_approval: parsed.data.blockSelfApproval }
          : {}),
        ...(parsed.data.expiryReminderDays ? { expiry_reminder_days: parsed.data.expiryReminderDays } : {}),
      })
      .eq("id", session.activeOrganizationId)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "Update failed" }, { status: 400 });
    }
    return NextResponse.json({ organization: mapOrgRow(data) });
  }

  const updated = mutateStore((store) => {
    const org = store.organizations.find((o) => o.id === session.activeOrganizationId);
    if (!org) return null;
    org.name = parsed.data.name;
    org.industry = parsed.data.industry;
    org.country = parsed.data.country;
    org.website = parsed.data.website || null;
    org.description = parsed.data.description || null;
    if (typeof parsed.data.requireDualApproval === "boolean") org.requireDualApproval = parsed.data.requireDualApproval;
    if (typeof parsed.data.blockSelfApproval === "boolean") org.blockSelfApproval = parsed.data.blockSelfApproval;
    if (parsed.data.expiryReminderDays) org.expiryReminderDays = parsed.data.expiryReminderDays;
    org.updatedAt = new Date().toISOString();
    return org;
  });

  if (!updated) return NextResponse.json({ error: "Organization not found" }, { status: 404 });
  return NextResponse.json({ organization: updated });
}
