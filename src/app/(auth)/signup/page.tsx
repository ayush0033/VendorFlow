"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [supabaseReady, setSupabaseReady] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setSupabaseReady(Boolean(d.supabaseConfigured)))
      .catch(() => setSupabaseReady(false));
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      setError("Connect Supabase in .env.local to register live accounts, or explore the Demo Workspace.");
      return;
    }
    const { error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, organization_name: orgName },
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    });
    if (err) {
      setLoading(false);
      setError(err.message);
      return;
    }
    await fetch("/api/auth/bootstrap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organizationName: orgName }),
    }).catch(() => {});
    setLoading(false);
    setDone(true);
  };

  if (done) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-8 text-center shadow-elevated">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-navy">Verify your email</h1>
        <p className="mt-2 text-sm text-ink-muted">
          We sent a verification link to <strong>{email}</strong>. Confirm your email to activate
          your VendorFlow workspace.
        </p>
        <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-brand hover:underline">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-line bg-surface p-7 sm:p-8 shadow-elevated">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-navy">Create your free account</h1>
        <p className="mt-1 text-sm text-ink-muted">Free forever. No credit card required.</p>
      </div>

      {supabaseReady === false && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">Preview Demo Mode active</p>
              <p className="mt-0.5">Add Supabase keys in hosting environment variables for live signups, or preview the workspace right away.</p>
              <Link href="/app" className="mt-2 inline-flex items-center gap-1 font-semibold text-navy underline">
                Open Demo Workspace <ArrowRight className="h-3 w-3" />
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

      <form onSubmit={handleSignup} className="space-y-4">
        <div>
          <Label htmlFor="su-name">Full Name</Label>
          <Input id="su-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Alex Rivera" />
        </div>
        <div>
          <Label htmlFor="su-org">Organization Name</Label>
          <Input id="su-org" required value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Northstar Manufacturing" />
        </div>
        <div>
          <Label htmlFor="su-email">Work Email</Label>
          <Input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
        </div>
        <div>
          <Label htmlFor="su-password">Password (min 8 characters)</Label>
          <Input id="su-password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        <Button type="submit" disabled={loading} size="lg" className="w-full">
          {loading ? "Creating account..." : "Get Started – It's Free"}
        </Button>
      </form>

      <p className="mt-4 text-center text-[11px] text-ink-subtle">
        Public signups always create standard organization accounts—never elevated master administrators.
      </p>

      <p className="mt-5 text-center text-xs text-ink-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
