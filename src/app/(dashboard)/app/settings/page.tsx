"use client";

import React, { useEffect, useState } from "react";
import { Plus, Save } from "lucide-react";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { ClientEncryptionTool } from "@/components/dashboard/ClientEncryptionTool";

export default function SettingsPage() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [country, setCountry] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [blockSelfApproval, setBlockSelfApproval] = useState(true);
  const [requireDualApproval, setRequireDualApproval] = useState(false);

  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgIndustry, setNewOrgIndustry] = useState("Construction");

  useEffect(() => {
    fetch("/api/orgs")
      .then((r) => r.json())
      .then((d) => {
        const o = d.activeOrganization;
        if (!o) return;
        setName(o.name);
        setIndustry(o.industry);
        setCountry(o.country);
        setWebsite(o.website ?? "");
        setDescription(o.description ?? "");
        setBlockSelfApproval(Boolean(o.blockSelfApproval));
        setRequireDualApproval(Boolean(o.requireDualApproval));
      });
  }, []);

  const saveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/orgs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, industry, country, website, description, blockSelfApproval, requireDualApproval }),
    });
    if (res.ok) toast({ type: "success", title: "Organization settings saved" });
    else toast({ type: "error", title: "Could not save settings" });
  };

  const createOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    const res = await fetch("/api/orgs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newOrgName, industry: newOrgIndustry, country: "United States" }),
    });
    if (res.ok) {
      toast({ type: "success", title: "New workspace created & activated" });
      setNewOrgName("");
      window.location.reload();
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-navy">Organization Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">Update workspace profile, approval policies, and create isolated organizations.</p>
      </div>

      <form onSubmit={saveOrg} className="rounded-3xl border border-line bg-surface p-6 shadow-subtle space-y-4">
        <h2 className="text-base font-semibold text-ink">Workspace Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Organization Name</Label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label>Industry</Label>
            <Input required value={industry} onChange={(e) => setIndustry(e.target.value)} />
          </div>
          <div>
            <Label>Country</Label>
            <Input required value={country} onChange={(e) => setCountry(e.target.value)} />
          </div>
          <div>
            <Label>Website</Label>
            <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" />
          </div>
        </div>
        <div>
          <Label>Description</Label>
          <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="border-t border-line pt-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-ink">Approval Policy Safeguards</h3>
          <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer">
            <input type="checkbox" checked={blockSelfApproval} onChange={(e) => setBlockSelfApproval(e.target.checked)} className="h-4 w-4 accent-navy" />
            Prevent users from approving or rejecting their own requests
          </label>
          <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer">
            <input type="checkbox" checked={requireDualApproval} onChange={(e) => setRequireDualApproval(e.target.checked)} className="h-4 w-4 accent-navy" />
            Flag high-value suppliers for dual reviewer sign-off
          </label>
        </div>

        <Button type="submit" size="sm">
          <Save className="h-3.5 w-3.5" /> Save Settings
        </Button>
      </form>

      <form onSubmit={createOrg} className="rounded-3xl border border-line bg-surface p-6 shadow-subtle space-y-4">
        <h2 className="text-base font-semibold text-ink">Create Additional Organization</h2>
        <p className="text-xs text-ink-muted">Every organization gets its own completely isolated suppliers, documents, categories, and team roster.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>New Organization Name</Label>
            <Input required value={newOrgName} onChange={(e) => setNewOrgName(e.target.value)} placeholder="Northbridge Construction Group" />
          </div>
          <div>
            <Label>Industry</Label>
            <Input value={newOrgIndustry} onChange={(e) => setNewOrgIndustry(e.target.value)} />
          </div>
        </div>
        <Button type="submit" variant="outline" size="sm">
          <Plus className="h-3.5 w-3.5" /> Create Organization
        </Button>
      </form>

      <ClientEncryptionTool />
    </PageTransition>
  );
}
