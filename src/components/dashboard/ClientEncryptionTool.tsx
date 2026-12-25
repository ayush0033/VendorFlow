"use client";

import React, { useState } from "react";
import { Lock, Unlock, ShieldCheck, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  decryptFileInBrowser,
  encryptFileInBrowser,
  type ClientEncryptedEnvelope,
} from "@/lib/security/client-e2ee";

export function ClientEncryptionTool() {
  const { toast } = useToast();
  const [passphrase, setPassphrase] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const downloadBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEncrypt = async () => {
    if (!file) {
      toast({ type: "error", title: "Select a file first" });
      return;
    }
    if (passphrase.length < 10) {
      toast({ type: "error", title: "Passphrase too short", description: "Use at least 10 characters." });
      return;
    }
    setBusy(true);
    try {
      const envelope = await encryptFileInBrowser(file, passphrase);
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: "application/json" });
      downloadBlob(blob, `${file.name}.vfenc.json`);
      toast({
        type: "success",
        title: "File encrypted locally",
        description: "Encrypted with AES-256-GCM directly in your browser.",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Encryption failed",
        description: err instanceof Error ? err.message : "Could not encrypt file",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDecrypt = async () => {
    if (!file || !passphrase) {
      toast({ type: "error", title: "Select a .vfenc.json file and enter its passphrase" });
      return;
    }
    setBusy(true);
    try {
      const raw = await file.text();
      const envelope = JSON.parse(raw) as ClientEncryptedEnvelope;
      const result = await decryptFileInBrowser(envelope, passphrase);
      downloadBlob(result.blob, result.fileName);
      toast({ type: "success", title: "File decrypted locally", description: result.fileName });
    } catch {
      toast({
        type: "error",
        title: "Decryption failed",
        description: "Incorrect passphrase or tampered encrypted envelope.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-line bg-surface p-6 shadow-subtle space-y-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-ink">
            Client-Side End-to-End File Encryption (Optional)
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            Encrypt sensitive supplier documents directly inside your browser using Web Crypto API
            (PBKDF2-SHA256 310,000 iterations + AES-256-GCM) before uploading. Your passphrase
            never leaves your device—lost passphrases cannot be recovered by VendorFlow.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="e2ee-file">Select Document or `.vfenc.json` Envelope</Label>
          <input
            id="e2ee-file"
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-xs text-ink-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white cursor-pointer"
          />
        </div>
        <div>
          <Label htmlFor="e2ee-pass">Encryption Passphrase (min 10 characters)</Label>
          <Input
            id="e2ee-pass"
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder="Never sent to any server"
            autoComplete="new-password"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 pt-1">
        <Button size="sm" onClick={handleEncrypt} disabled={busy}>
          <Lock className="h-3.5 w-3.5" />
          Encrypt &amp; Download
        </Button>
        <Button size="sm" variant="outline" onClick={handleDecrypt} disabled={busy}>
          <Unlock className="h-3.5 w-3.5" />
          Decrypt Envelope
        </Button>
        <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle self-center ml-1">
          <Download className="h-3 w-3" /> Runs 100% locally in-browser
        </span>
      </div>
    </div>
  );
}
