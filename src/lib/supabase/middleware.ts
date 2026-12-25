import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isDemoMode, isSupabaseConfigured } from "../env";
import { isTrustedRequestOrigin } from "../security/csrf";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const pathname = request.nextUrl.pathname;

  // Enforce CSRF same-origin validation on state-changing API requests
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/cron/")) {
    const trusted = isTrustedRequestOrigin({
      method: request.method,
      originHeader: request.headers.get("origin"),
      hostHeader: request.headers.get("host"),
      allowedAppUrl: process.env.NEXT_PUBLIC_APP_URL,
    });
    if (!trusted) {
      return NextResponse.json(
        { error: "Cross-origin state-changing request rejected" },
        { status: 403 }
      );
    }
  }

  // Keep authenticated application and master admin pages out of search engine indexes
  if (pathname.startsWith("/app") || pathname.startsWith("/master-admin") || pathname.startsWith("/portal")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  // If Supabase is not configured yet and demo mode is active, allow local exploration cleanly
  if (!isSupabaseConfigured()) {
    if (!isDemoMode() && (pathname.startsWith("/app") || pathname.startsWith("/master-admin"))) {
      return NextResponse.redirect(new URL("/login?setup=supabase", request.url));
    }
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if ((pathname.startsWith("/app") || pathname.startsWith("/master-admin")) && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Master admin routes require a VERIFIED Supabase Auth email strictly matching MASTER_ADMIN_EMAIL
  if (pathname.startsWith("/master-admin") && user) {
    const masterEmail = process.env.MASTER_ADMIN_EMAIL?.trim().toLowerCase();
    const isVerified = Boolean(user.email_confirmed_at);
    if (!masterEmail || !isVerified || user.email?.toLowerCase() !== masterEmail) {
      return NextResponse.redirect(new URL("/app?error=forbidden", request.url));
    }
  }

  return response;
}
