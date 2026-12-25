"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, FileUp, Save, ShieldCheck, AlertTriangle } from "lucide-react";
import { VendorFlowLogo } from "@/components/brand/VendorFlowLogo";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from "@/lib/constants";
import { useToast } from "@/components/ui/toast";

interface InvitationInfo {
  id: string;
  companyName: string;
  email: string;
  requiredDocuments: DocumentCategory[];
  status: string;
  draftPayload: Record<string, string> | null;
  expiresAt: string;
  organizationName: string;
}

export default function SupplierPortalPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? "";
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<InvitationInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    companyName: "",
    legalBusinessName: "",
    registrationNumber: "",
    country: "",
    businessAddress: "",
    website: "",
    primaryContact: "",
    contactEmail: "",
    contactPhone: "",
    businessCategory: "Raw Materials",
    taxReference: "",
    description: "",
  });

  const [uploads, setUploads] = useState<Record<string, { fileName: string; expirationDate: string }>>({});

  useEffect(() => {
    if (!token) return;
    fetch(`/api/onboarding/portal/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Invalid invitation");
        setInvite(data.invitation);
        setForm((prev) => ({
          ...prev,
          companyName: data.invitation.draftPayload?.companyName ?? data.invitation.companyName ?? "",
          contactEmail: data.invitation.draftPayload?.contactEmail ?? data.invitation.email ?? "",
          legalBusinessName: data.invitation.draftPayload?.legalBusinessName ?? "",
          registrationNumber: data.invitation.draftPayload?.registrationNumber ?? "",
          country: data.invitation.draftPayload?.country ?? "",
          businessAddress: data.invitation.draftPayload?.businessAddress ?? "",
          website: data.invitation.draftPayload?.website ?? "",
          primaryContact: data.invitation.draftPayload?.primaryContact ?? "",
          contactPhone: data.invitation.draftPayload?.contactPhone ?? "",
          businessCategory: data.invitation.draftPayload?.businessCategory ?? "Raw Materials",
          taxReference: data.invitation.draftPayload?.taxReference ?? "",
          description: data.invitation.draftPayload?.description ?? "",
        }));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load invitation"))
      .finally(() => setLoading(false));
  }, [token]);

  const saveDraft = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/onboarding/portal/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "draft", draft: form }),
      });
      if (res.ok) {
        toast({ type: "success", title: "Draft saved", description: "You can close this page and resume anytime with your link." });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const docs = (invite?.requiredDocuments ?? [])
      .filter((cat) => uploads[cat]?.fileName)
      .map((cat) => ({
        name: DOCUMENT_CATEGORY_LABELS[cat],
        category: cat,
        fileName: uploads[cat].fileName,
        expirationDate: uploads[cat].expirationDate || null,
      }));

    try {
      const res = await fetch(`/api/onboarding/portal/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, documents: docs }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: "Please check required fields", description: data.error });
        return;
      }
      setSubmitted(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="text-sm text-ink-muted">Loading secure supplier portal...</div>
      </div>
    );
  }

  if (error || !invite) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-line bg-surface p-8 text-center shadow-elevated">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-navy">Invitation Unavailable</h1>
          <p className="mt-2 text-sm text-ink-muted">{error ?? "This link is no longer valid."}</p>
        </div>
      </div>
    );
  }

  if (submitted || invite.status === "submitted") {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-3xl border border-line bg-surface p-8 text-center shadow-elevated">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-navy">Submission Received</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Thank you, <strong>{form.companyName || invite.companyName}</strong>. Your onboarding
            details and compliance documents have been submitted to{" "}
            <strong>{invite.organizationName}</strong> for review.
          </p>
        </div>
      </div>
    );
  }

  const progressPct = step === 1 ? 33 : step === 2 ? 66 : 100;

  return (
    <div className="min-h-screen bg-canvas py-8 px-4 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <VendorFlowLogo size="sm" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 w-fit">
            <ShieldCheck className="h-3.5 w-3.5" />
            Secure Onboarding Portal
          </span>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-elevated">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Invited by {invite.organizationName}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy">
            Supplier Registration
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            Complete your business profile and attach requested compliance documents. Your progress
            can be saved anytime.
          </p>

          {/* Animated progress bar */}
          <div className="mt-6">
            <div className="flex justify-between text-[11px] font-medium text-ink-muted mb-1.5">
              <span className={step >= 1 ? "text-navy font-semibold" : ""}>1. Company Info</span>
              <span className={step >= 2 ? "text-navy font-semibold" : ""}>2. Contact &amp; Details</span>
              <span className={step >= 3 ? "text-navy font-semibold" : ""}>3. Documents</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.3 }}
                className="h-full rounded-full bg-brand"
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Company Name *</Label>
                    <Input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                  </div>
                  <div>
                    <Label>Legal Business Name *</Label>
                    <Input required value={form.legalBusinessName} onChange={(e) => setForm({ ...form, legalBusinessName: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Registration Number *</Label>
                    <Input required value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
                  </div>
                  <div>
                    <Label>Tax ID / Reference (optional)</Label>
                    <Input value={form.taxReference} onChange={(e) => setForm({ ...form, taxReference: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Country *</Label>
                    <Input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
                  </div>
                  <div>
                    <Label>Business Category *</Label>
                    <Input required value={form.businessCategory} onChange={(e) => setForm({ ...form, businessCategory: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label>Business Address *</Label>
                  <Input required value={form.businessAddress} onChange={(e) => setForm({ ...form, businessAddress: e.target.value })} />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Primary Contact *</Label>
                    <Input required value={form.primaryContact} onChange={(e) => setForm({ ...form, primaryContact: e.target.value })} />
                  </div>
                  <div>
                    <Label>Contact Email *</Label>
                    <Input type="email" required value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Contact Phone *</Label>
                    <Input required value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
                  </div>
                  <div>
                    <Label>Website (optional)</Label>
                    <Input type="url" placeholder="https://" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label>Company Description *</Label>
                  <Textarea
                    required
                    rows={4}
                    placeholder="Briefly describe the products or services you supply..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3.5">
                <p className="text-xs text-ink-muted">
                  Attach the requested compliance files. Expiration dates help prevent service interruptions.
                </p>
                {invite.requiredDocuments.map((cat) => (
                  <div key={cat} className="rounded-2xl border border-line bg-canvas/50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {DOCUMENT_CATEGORY_LABELS[cat]}
                      </span>
                      <FileUp className="h-4 w-4 text-brand" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="text-[11px]">Select File (PDF, PNG, JPG, DOCX)</Label>
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp,.docx"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setUploads((prev) => ({
                                ...prev,
                                [cat]: {
                                  fileName: file.name,
                                  expirationDate: prev[cat]?.expirationDate ?? "",
                                },
                              }));
                            }
                          }}
                          className="w-full text-xs text-ink-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-navy-600"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px]">Expiration Date (if applicable)</Label>
                        <Input
                          type="date"
                          value={uploads[cat]?.expirationDate ?? ""}
                          onChange={(e) =>
                            setUploads((prev) => ({
                              ...prev,
                              [cat]: {
                                fileName: prev[cat]?.fileName ?? "",
                                expirationDate: e.target.value,
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <Button variant="outline" size="sm" onClick={saveDraft} disabled={saving}>
                <Save className="h-3.5 w-3.5" />
                Save Draft
              </Button>
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <Button variant="secondary" size="sm" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
                    Back
                  </Button>
                )}
                {step < 3 ? (
                  <Button size="sm" onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}>
                    Continue
                  </Button>
                ) : (
                  <Button type="submit" variant="brand" size="sm" disabled={saving}>
                    {saving ? "Submitting..." : "Submit Registration"}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
