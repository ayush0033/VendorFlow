"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      setError("Supabase Auth is not configured in this local environment.");
      return;
    }
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (err) setError(err.message);
    else setSent(true);
  };

  if (sent) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-8 text-center shadow-elevated">
        <CheckCircle2 className="mx-auto h-10 w-10 text-teal-600" />
        <h1 className="mt-4 text-xl font-bold text-navy">Check your email</h1>
        <p className="mt-2 text-sm text-ink-muted">If an account exists for {email}, a reset link is on its way.</p>
        <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-brand hover:underline">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-line bg-surface p-8 shadow-elevated">
      <h1 className="text-2xl font-bold text-navy">Reset password</h1>
      <p className="mt-1 text-sm text-ink-muted">Enter your account email to receive a secure reset link.</p>
      {error && <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="fp-email">Email Address</Label>
          <Input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
        </div>
        <Button type="submit" disabled={loading} size="lg" className="w-full">
          {loading ? "Sending..." : "Send Reset Link"}
        </Button>
      </form>
      <p className="mt-5 text-center text-xs text-ink-muted">
        <Link href="/login" className="font-semibold text-brand hover:underline">Back to login</Link>
      </p>
    </div>
  );
}
