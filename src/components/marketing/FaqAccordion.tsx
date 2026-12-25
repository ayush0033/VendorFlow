"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Is VendorFlow really free and open source?",
    a: "Yes. VendorFlow Community is free with no artificial feature restrictions, no mandatory subscriptions, and MIT-licensed source code you can self-host or inspect.",
  },
  {
    q: "How are supplier documents stored and protected?",
    a: "In production Supabase deployments, all uploaded documents are stored in a strictly private storage bucket scoped by organization ID. Access requires server-side authentication, tenant checks, and short-lived signed URLs.",
  },
  {
    q: "Do suppliers need to create an account to submit onboarding documents?",
    a: "No. Procurement teams send a cryptographically secure invitation link. Suppliers open the mobile-friendly portal, save draft progress anytime, and submit documents without friction.",
  },
  {
    q: "Can multiple teams or subsidiaries use separate workspaces?",
    a: "Yes. VendorFlow supports multi-organization workspaces with Row Level Security (RLS) so each organization's suppliers, documents, approvals, and users remain strictly isolated.",
  },
  {
    q: "Can I request custom workflows or enterprise integrations?",
    a: "Absolutely. Reach out through the Contact page or email gelotayush@gmail.com to discuss custom dashboards, ERP integrations, or tailored onboarding flows.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {FAQS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-4.5 py-5 text-left text-sm font-semibold text-ink hover:bg-canvas/50 transition-colors"
              aria-expanded={isOpen}
            >
              <span>{item.q}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200",
                  isOpen && "rotate-180 text-brand"
                )}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <p className="px-6 pb-5 text-sm leading-relaxed text-ink-muted">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
