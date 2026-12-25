import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureSupabaseUserBootstrapped } from "@/lib/supabase/bootstrap";
import { ACTIVE_ORG_COOKIE } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

/**
 * Called after Supabase Auth login/signup to securely bootstrap the user's
 * profile, initial organization workspace, and server-side MASTER_ADMIN_EMAIL flag.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "demo" });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const orgName =
    typeof body.organizationName === "string"
      ? body.organizationName
      : (user.user_metadata?.organization_name as string | undefined);

  const result = await ensureSupabaseUserBootstrapped({
    userId: user.id,
    email: user.email,
    fullName:
      (user.user_metadata?.full_name as string | undefined) ??
      user.email.split("@")[0] ??
      "User",
    organizationName: orgName,
    emailVerified: Boolean(user.email_confirmed_at),
  });

  const res = NextResponse.json({
    ok: true,
    organizationId: result.organizationId,
    isMasterAdmin: result.isMasterAdmin,
  });

  if (result.organizationId) {
    res.cookies.set(ACTIVE_ORG_COOKIE, result.organizationId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return res;
}
