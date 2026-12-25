"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  Building2,
  CheckSquare,
  ChevronLeft,
  ChevronsUpDown,
  FileText,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { VendorFlowLogo } from "@/components/brand/VendorFlowLogo";
import { cn, getInitials } from "@/lib/utils";
import { DEMO_BANNER_NOTICE } from "@/lib/constants";
import type { Organization } from "@/lib/types/domain";
import { Modal } from "@/components/ui/modal";

const MENU_ITEMS = [
  { label: "Overview", href: "/app", icon: LayoutDashboard },
  { label: "Suppliers", href: "/app/suppliers", icon: Building2 },
  { label: "Onboarding", href: "/app/onboarding", icon: UserPlus },
  { label: "Documents", href: "/app/documents", icon: FileText },
  { label: "Approvals", href: "/app/approvals", icon: CheckSquare },
  { label: "Categories", href: "/app/categories", icon: FolderKanban },
  { label: "Notifications", href: "/app/notifications", icon: Bell, badge: true },
  { label: "Reports", href: "/app/reports", icon: BarChart3 },
  { label: "Team Members", href: "/app/team", icon: Users },
  { label: "Settings", href: "/app/settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [activeOrg, setActiveOrg] = useState<Organization | null>(null);
  const [user, setUser] = useState<{ fullName: string; email: string } | null>(null);
  const [isMasterAdmin, setIsMasterAdmin] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);

  const loadContext = () => {
    fetch("/api/orgs")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setOrgs(d.organizations ?? []);
        setActiveOrg(d.activeOrganization ?? null);
        setUser(d.user ?? null);
        setIsMasterAdmin(Boolean(d.isMasterAdmin));
        setIsDemo(Boolean(d.isDemo));
      })
      .catch(() => {});

    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setUnreadCount(d.unreadCount ?? 0);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadContext();
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const switchOrg = async (organizationId: string) => {
    setOrgMenuOpen(false);
    await fetch("/api/orgs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "switch", organizationId }),
    });
    loadContext();
    router.refresh();
  };

  const quickItems = [
    ...MENU_ITEMS.map((m) => ({ label: m.label, href: m.href, hint: "Navigate" })),
    { label: "Invite Supplier", href: "/app/onboarding", hint: "Action" },
    { label: "Master Admin Console", href: "/master-admin", hint: "Platform" },
  ].filter((i) => i.label.toLowerCase().includes(commandQuery.trim().toLowerCase()));

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-5 pb-4">
        <Link href="/" className="inline-flex">
          <VendorFlowLogo size="sm" />
        </Link>

        {/* Organization welcome card & switcher */}
        <div className="relative mt-5">
          <button
            onClick={() => setOrgMenuOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-line bg-canvas/70 px-3 py-2.5 text-left transition-colors hover:bg-slate-100/80"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-ink-subtle">Welcome back,</p>
              <p className="truncate text-xs font-semibold text-ink">
                {activeOrg?.name ?? "VendorFlow Workspace"}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-navy text-[10px] font-semibold text-white">
                {getInitials(user?.fullName ?? "VF")}
              </span>
              <ChevronsUpDown className="h-3.5 w-3.5 text-ink-subtle" />
            </div>
          </button>

          {orgMenuOpen && orgs.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-2xl border border-line bg-surface p-1.5 shadow-elevated">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                Switch Workspace
              </p>
              {orgs.map((o) => (
                <button
                  key={o.id}
                  onClick={() => switchOrg(o.id)}
                  className={cn(
                    "w-full rounded-xl px-2.5 py-2 text-left text-xs transition-colors",
                    o.id === activeOrg?.id
                      ? "bg-navy-50 font-semibold text-navy"
                      : "text-ink-muted hover:bg-canvas hover:text-ink"
                  )}
                >
                  <p className="truncate">{o.name}</p>
                  <p className="text-[10px] opacity-75">{o.industry} • {o.country}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Navigation */}
      <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        <div>
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
            Menu
          </p>
          <div className="space-y-0.5">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/app"
                  ? pathname === "/app"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "group relative flex items-center justify-between rounded-full px-3.5 py-2.5 text-[13px] font-medium transition-all duration-150",
                    active
                      ? "bg-navy text-white shadow-subtle"
                      : "text-ink-muted hover:bg-slate-100/80 hover:text-ink"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-white" : "text-ink-subtle group-hover:text-ink"
                      )}
                    />
                    {item.label}
                  </span>
                  {item.badge && unreadCount > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums",
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-ink-muted"
                      )}
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
            Support
          </p>
          <div className="space-y-0.5">
            <Link
              href="/app/help"
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[13px] font-medium transition-colors",
                pathname === "/app/help"
                  ? "bg-navy text-white"
                  : "text-ink-muted hover:bg-slate-100/80 hover:text-ink"
              )}
            >
              <HelpCircle className="h-4 w-4 shrink-0" />
              Help &amp; Support
            </Link>

            {isMasterAdmin && (
              <Link
                href="/master-admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[13px] font-medium text-brand hover:bg-brand-50 transition-colors"
              >
                <Shield className="h-4 w-4 shrink-0" />
                Master Admin
              </Link>
            )}
          </div>
        </div>
      </nav>

      <div className="border-t border-line px-5 py-3.5 text-[11px] text-ink-subtle">
        <p className="truncate font-medium text-ink">{user?.fullName ?? "Workspace User"}</p>
        <p className="truncate">{user?.email ?? ""}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-line bg-surface sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-navy/35 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-surface shadow-modal"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 rounded-full p-1.5 text-ink-muted hover:bg-slate-100"
                aria-label="Close sidebar"
              >
                <X className="h-4 w-4" />
              </button>
              {renderNavContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line/70 bg-canvas/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to home</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCommandOpen(true)}
              aria-label="Quick search"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3 sm:px-3.5 text-xs text-ink-muted hover:border-line-strong hover:text-ink transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search...</span>
              <kbd className="hidden md:inline rounded bg-canvas px-1.5 py-0.5 text-[10px] font-medium border border-line">
                ⌘K
              </kbd>
            </button>
            <Link
              href="/app/notifications"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink-muted hover:text-ink transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-surface" />
              )}
            </Link>
            <Link
              href="/app/onboarding"
              title="Invite new supplier"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-white shadow-subtle hover:bg-navy-600 transition-colors"
            >
              <Sparkles className="h-4 w-4" />
            </Link>
          </div>
        </header>

        {/* Honest Demo Mode Banner */}
        {isDemo && (
          <div className="no-print border-b border-amber-200/80 bg-amber-50/90 px-4 py-2 text-[11px] font-medium text-amber-900 sm:px-6 lg:px-8">
            <span className="font-semibold">Demo Environment:</span> {DEMO_BANNER_NOTICE}
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      {/* Command Palette */}
      <Modal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        title="Quick Jump"
        description="Jump to any VendorFlow page or workflow."
        size="sm"
      >
        <input
          autoFocus
          value={commandQuery}
          onChange={(e) => setCommandQuery(e.target.value)}
          placeholder="Type a page or action..."
          className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm outline-none focus:border-brand/50"
        />
        <div className="mt-3 space-y-1">
          {quickItems.map((item) => (
            <button
              key={item.href + item.label}
              onClick={() => {
                setCommandOpen(false);
                setCommandQuery("");
                router.push(item.href);
              }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-ink hover:bg-canvas transition-colors"
            >
              <span className="font-medium">{item.label}</span>
              <span className="text-[11px] text-ink-subtle">{item.hint}</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
