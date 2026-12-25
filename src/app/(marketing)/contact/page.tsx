"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MessageSquare, Send } from "lucide-react";
import { CONTACT_EMAIL } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function ContactPage() {
  const { toast } = useToast();
  const [category, setCategory] = useState("contact");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmittedNotice(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, name, email, company, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ type: "error", title: "Could not send message", description: data.error });
        return;
      }
      setSubmittedNotice(data.notice ?? "Your message has been sent successfully. We'll respond shortly.");
      setName("");
      setEmail("");
      setCompany("");
      setSubject("");
      setMessage("");
      toast({ type: "success", title: "Message received" });
    } catch {
      toast({ type: "error", title: "Network error", description: "Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Contact</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-navy">Get in touch</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Send feature requests, report bugs, ask about custom development, or reach out with
              business inquiries.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand">
                <Mail className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">Direct Email</p>
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-sm text-brand hover:underline">
                  {CONTACT_EMAIL}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <MessageSquare className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">What we help with</p>
                <p className="text-xs text-ink-muted leading-relaxed mt-0.5">
                  General questions, open-source contributions, custom integrations, tailored
                  supplier workflows, and bug reports.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-line bg-surface p-7 sm:p-8 shadow-subtle space-y-4">
            {submittedNotice && (
              <div className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-teal-600" />
                <span>{submittedNotice}</span>
              </div>
            )}

            <div>
              <Label htmlFor="contact-category">Inquiry Type</Label>
              <Select id="contact-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="contact">General Contact</option>
                <option value="feature_request">Feature Request</option>
                <option value="bug_report">Bug Report</option>
                <option value="customization">Customization Request</option>
                <option value="business_inquiry">Business Inquiry</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contact-name">Your Name</Label>
                <Input id="contact-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Rivera" />
              </div>
              <div>
                <Label htmlFor="contact-email">Work Email</Label>
                <Input id="contact-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@company.com" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contact-company">Company (optional)</Label>
                <Input id="contact-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Manufacturing" />
              </div>
              <div>
                <Label htmlFor="contact-subject">Subject</Label>
                <Input id="contact-subject" required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Custom ERP integration inquiry" />
              </div>
            </div>

            <div>
              <Label htmlFor="contact-message">Message</Label>
              <Textarea
                id="contact-message"
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your team, workflow, or issue..."
              />
            </div>

            <Button type="submit" disabled={submitting} size="lg" className="w-full">
              <Send className="h-4 w-4" />
              {submitting ? "Sending..." : "Send Message"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
