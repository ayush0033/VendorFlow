import React from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";

export default function VerifyEmailPage() {
  return (
    <div className="rounded-3xl border border-line bg-surface p-8 text-center shadow-elevated">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
        <MailCheck className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-navy">Email Verification</h1>
      <p className="mt-2 text-sm text-ink-muted leading-relaxed">
        If you arrived here from a verification email, your account confirmation is being finalized.
        You can now sign in to your VendorFlow workspace.
      </p>
      <Link
        href="/login"
        className="mt-6 inline-flex items-center justify-center rounded-full bg-navy px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-600"
      >
        Continue to Login
      </Link>
    </div>
  );
}
