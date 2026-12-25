"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supabaseReady, setSupabaseReady] = useState<boolean | null>(null);
  const [googleReady, setGoogleReady] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        setSupabaseReady(Boolean(d.supabaseConfigured));
        setGoogleReady(Boolean(d.googleAuthConfigured));
      })
      .catch(() => setSupabaseReady(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      setError(
        "Supabase authentication is not configured yet. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, or open the Demo Workspace below."
      );
      return;
    }

    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) {
      setLoading(false);
      setError(authError.message);
      return;
    }
    await fetch("/api/auth/bootstrap", { method: "POST" }).catch(() => {});
    setLoading(false);
    router.push("/app");
    router.refresh();
  };

  const handleGoogleLogin = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !googleReady) return;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/app` },
    });
  };

  return (
    <div className="rounded-3xl border border-line bg-surface p-7 sm:p-8 shadow-elevated">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-navy">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-muted">Sign in to your VendorFlow workspace.</p>
      </div>

      {supabaseReady === false && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">Live authentication is not connected yet</p>
              <p className="mt-0.5">
                Configure your Supabase environment variables in hosting settings to enable live
                accounts, or explore the preview Demo Workspace below.
              </p>
              <Link
                href="/app"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-navy underline"
              >
                Enter Demo Workspace <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <Label htmlFor="login-email">Email Address</Label>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label htmlFor="login-password" className="mb-0">Password</Label>
            <Link href="/forgot-password" className="text-xs font-medium text-brand hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        <Button type="submit" disabled={loading} size="lg" className="w-full">
          <Lock className="h-4 w-4" />
          {loading ? "Signing in..." : "Sign In"}
        </Button>
      </form>

      {/* Only enable Google SSO when explicitly configured */}
      {googleReady ? (
        <button
          onClick={handleGoogleLogin}
          className="mt-3 w-full rounded-full border border-line bg-surface py-2.5 text-sm font-medium text-ink hover:bg-canvas transition-colors"
        >
          Continue with Google
        </button>
      ) : (
        <p className="mt-4 text-center text-[11px] text-ink-subtle">
          Google Sign-In is disabled until OAuth credentials are configured in Supabase.
        </p>
      )}

      <p className="mt-6 text-center text-xs text-ink-muted">
        Don't have an account?{" "}
        <Link href="/signup" className="font-semibold text-brand hover:underline">
          Create free workspace
        </Link>
      </p>
    </div>
  );
}
