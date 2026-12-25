"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, ExternalLink, Send, UserPlus } from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

interface SafeInvitation {
  id: string;
  email: string;
  companyName: string;
  previewToken?: string;
  requiredDocuments: DocumentCategory[];
  status: string;
  expiresAt: string;
  sentAt: string;
  submittedAt: string | null;
}

export default function OnboardingPage() {
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<SafeInvitation[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createdPortalUrl, setCreatedPortalUrl] = useState<string | null>(null);
  const [emailNotice, setEmailNotice] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [requiredDocs, setRequiredDocs] = useState<DocumentCategory[]>([
    "business_registration",
    "tax_documentation",
    "insurance_certificate",
  ]);
  const [sending, setSending] = useState(false);

  const load = async () => {
    const res = await fetch("/api/onboarding");
    if (res.ok) {
      const data = await res.json();
      setInvitations(data.invitations ?? []);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleDoc = (cat: DocumentCategory) => {
    setRequiredDocs((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requiredDocs.length === 0) {
      toast({ type: "error", title: "Select at least one required document" });
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, companyName, requiredDocuments: requiredDocs }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: "Failed to create invitation", description: data.error });
        return;
      }
      setCreatedPortalUrl(data.portalUrl);
      setEmailNotice(data.emailDelivery?.notice ?? null);
      setEmail("");
      setCompanyName("");
      await load();
      toast({ type: "success", title: "Invitation created" });
    } finally {
      setSending(false);
    }
  };

  const copyLink = async (url: string) => {
    await navigator.clipboard.writeText(url);
    toast({ type: "success", title: "Secure link copied" });
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">
            Supplier Onboarding
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Send cryptographically secure self-registration links and track onboarding progress.
          </p>
        </div>
        <Button size="sm" onClick={() => { setCreatedPortalUrl(null); setEmailNotice(null); setCreateOpen(true); }}>
          <UserPlus className="h-3.5 w-3.5" />
          Invite Supplier
        </Button>
      </div>

      <div className="rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-subtle overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-line text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
              <th className="pb-3 pr-4">Company</th>
              <th className="pb-3 pr-4">Email</th>
              <th className="pb-3 pr-4">Required Docs</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4">Expires</th>
              <th className="pb-3 text-right">Portal Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {invitations.map((inv) => {
              const variant =
                inv.status === "submitted" || inv.status === "approved"
                  ? "teal"
                  : inv.status === "in_progress"
                    ? "brand"
                    : "amber";
              return (
                <tr key={inv.id} className="hover:bg-canvas/50">
                  <td className="py-3.5 pr-4 font-semibold text-ink whitespace-nowrap">{inv.companyName}</td>
                  <td className="py-3.5 pr-4 text-ink-muted whitespace-nowrap">{inv.email}</td>
                  <td className="py-3.5 pr-4">
                    <div className="flex flex-wrap gap-1">
                      {inv.requiredDocuments.map((d) => (
                        <span key={d} className="rounded-full bg-canvas border border-line px-2 py-0.5 text-[10px] text-ink-muted">
                          {DOCUMENT_CATEGORY_LABELS[d]}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge variant={variant}>{inv.status.replace("_", " ")}</Badge>
                  </td>
                  <td className="py-3.5 pr-4 text-ink-muted whitespace-nowrap">{formatDate(inv.expiresAt)}</td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    {inv.previewToken ? (
                      <Link
                        href={`/portal/${inv.previewToken}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[11px] font-medium text-navy hover:bg-canvas"
                      >
                        Open Portal <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span className="text-[11px] text-ink-subtle">Hashed &amp; sent</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {invitations.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center text-xs text-ink-muted">
                  No invitations sent yet. Click &quot;Invite Supplier&quot; to begin.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Invite Supplier to Onboard"
        description="A CSPRNG token is generated and only its SHA-256 hash is persisted."
        size="lg"
      >
        {createdPortalUrl ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-teal-600 mt-0.5" />
              <div>
                <p className="font-semibold">Onboarding invitation created!</p>
                <p className="mt-1 break-all font-mono text-[11px]">{createdPortalUrl}</p>
              </div>
            </div>
            {emailNotice && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {emailNotice}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => copyLink(createdPortalUrl)}>
                <Copy className="h-3.5 w-3.5" /> Copy Link
              </Button>
              <a
                href={createdPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-navy px-4 text-xs font-semibold text-white"
              >
                Open Portal <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleInvite} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Company Name *</Label>
                <Input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Clearline Plastics Ltd" />
              </div>
              <div>
                <Label>Supplier Contact Email *</Label>
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="onboarding@supplier.com" />
              </div>
            </div>
            <div>
              <Label>Required Documents *</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <label
                    key={cat}
                    className="flex items-center gap-2 rounded-xl border border-line bg-canvas/50 px-3 py-2 text-xs cursor-pointer hover:bg-canvas"
                  >
                    <input
                      type="checkbox"
                      checked={requiredDocs.includes(cat)}
                      onChange={() => toggleDoc(cat)}
                    />
                    <span>{DOCUMENT_CATEGORY_LABELS[cat]}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={sending}>
                <Send className="h-3.5 w-3.5" />
                {sending ? "Creating..." : "Send Invitation"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </PageTransition>
  );
}
