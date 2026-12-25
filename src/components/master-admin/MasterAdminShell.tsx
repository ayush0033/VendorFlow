"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { VendorFlowLogo } from "@/components/brand/VendorFlowLogo";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Platform Overview", href: "/master-admin", icon: LayoutDashboard },
  { label: "User Management", href: "/master-admin/users", icon: Users },
  { label: "Organizations", href: "/master-admin/organizations", icon: Building2 },
  { label: "Product Analytics", href: "/master-admin/analytics", icon: Activity },
  { label: "Audit Logs", href: "/master-admin/audit-logs", icon: ClipboardList },
  { label: "System Settings", href: "/master-admin/settings", icon: Settings },
];

export function MasterAdminShell({
  children,
  adminEmail,
  isDemo,
}: {
  children: React.ReactNode;
  adminEmail: string;
  isDemo: boolean;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Dedicated Master Admin dark navy sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-navy text-white flex flex-col justify-between">
        <div>
          <div className="px-5 pt-6 pb-5 border-b border-white/10">
            <VendorFlowLogo tone="light" size="sm" />
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
              <Shield className="h-3 w-3" /> Master Admin Console
            </div>
          </div>

          <nav className="p-3 space-y-0.5">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/master-admin"
                  ? pathname === "/master-admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-brand text-white"
                      : "text-navy-100 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <Link
            href="/app"
            className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/20 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to App Workspace
          </Link>
          <p className="px-1 text-[11px] text-navy-200 truncate">{adminEmail}</p>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {isDemo && (
          <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-[11px] font-medium text-amber-900">
            <strong>Demo Mode:</strong> Displaying clearly labeled sample analytics &amp; accounts.
            In production, <code>/master-admin</code> strictly verifies <code>MASTER_ADMIN_EMAIL</code> server-side via Supabase Auth.
          </div>
        )}
        <main className="flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
