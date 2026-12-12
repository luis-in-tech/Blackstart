"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  Compass,
  FileCheck2,
  GitBranch,
  LogOut,
  Menu,
  ShieldAlert,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { BlackstartLogo } from "@/components/BlackstartLogo";
import { formatManilaTimestamp } from "@/lib/ph-format";
import { BLACKSTART_ROLES, useBlackstartRbac, type BlackstartRole } from "@/lib/rbac";

const WORKSPACE_LINKS = [
  { href: "/dashboard/macro-shield", label: "Macro Shield", sub: "Pax Silica & Monte Carlo", icon: ShieldAlert },
  { href: "/dashboard/feeders", label: "Feeder Triage", sub: "Isolation Forest & CSV ETL", icon: Activity },
  { href: "/dashboard/tranches", label: "Capital Tranches", sub: "Gate Locks & ROI", icon: GitBranch },
  { href: "/dashboard/erc-report", label: "ERC Report", sub: "Loss Segregation & Sign-Off", icon: FileCheck2 },
  { href: "/field", label: "Field PWA", sub: "Offline IndexedDB Sync", icon: WifiOff },
  { href: "/dashboard/members", label: "Members", sub: "Invitations & Roles", icon: Users },
] as const;

const PROGRAM_NAV_LINKS = [
  { href: "/", label: "Overview", exact: true },
  { href: "/#architecture", label: "Workflows", exact: false },
  { href: "/#ec-portfolio", label: "Portfolio", exact: false },
  { href: "/#security", label: "Controls", exact: false },
  { href: "/dashboard/erc-report", label: "ERC Filing", exact: true },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, activeRole, setActiveRole, logout } = useBlackstartRbac();
  const [manilaClock, setManilaClock] = useState<string>("--:--:-- PHT");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isPublicRoute =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/invite/") ||
    pathname.startsWith("/reset-password/");

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      setManilaClock(formatManilaTimestamp(new Date()));
    }, 0);
    const intervalId = window.setInterval(() => {
      setManilaClock(formatManilaTimestamp(new Date()));
    }, 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, []);

  if (isPublicRoute) {
    return (
      <div className="min-h-screen bg-obsidian text-text-primary">
        <header className="print:hidden">
          {/* Tier 1: White Institutional Brand Bar */}
          <div className="border-b border-[#D5DCE3] bg-white">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
              <Link href="/" className="inline-flex items-center">
                <BlackstartLogo size="md" />
              </Link>

              <div className="flex items-center gap-2.5">
                {user !== null ? (
                  <>
                    <Link
                      href="/dashboard/macro-shield"
                      className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#006CA8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00588A]"
                    >
                      <span>Open console</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                      }}
                      className="rounded-[3px] border border-[#BFC8D1] bg-white px-3.5 py-2 text-xs font-medium text-[#52606D] transition-colors hover:bg-[#F4F5F3] hover:text-[#182026]"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="rounded-[3px] border border-[#BFC8D1] bg-white px-4 py-2 text-xs font-semibold text-[#182026] transition-colors hover:bg-[#F4F5F3]"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#006CA8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00588A]"
                    >
                      <span>Create account</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Tier 2: Warm Stone Program Band */}
          <div className="border-b border-[#D5DCE3] bg-[#ECEEEB]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 sm:px-8">
              <span className="py-2.5 font-display text-lg font-semibold tracking-tight text-[#2B3640]">
                Grid Capital Governance
              </span>

              <nav aria-label="Program navigation" className="flex flex-wrap items-center">
                {PROGRAM_NAV_LINKS.map((item) => {
                  const isActive = item.exact && pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={
                        isActive
                          ? "bg-[#5B6770] px-4 py-3 text-sm font-medium text-white"
                          : "px-4 py-3 text-sm font-medium text-[#2B3640] transition-colors hover:bg-[#DFE3E7]"
                      }
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </header>

        <div>{children}</div>
      </div>
    );
  }

  const currentRoleMeta = BLACKSTART_ROLES.find((item) => item.role === activeRole);
  const activeWorkspaceItem = WORKSPACE_LINKS.find((item) => pathname.startsWith(item.href));

  return (
    <div className="flex min-h-screen bg-white text-text-primary">
      {/* Desktop Left Sidebar Rail */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#D5DCE3] bg-white p-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto print:hidden lg:print:hidden">
        <div className="space-y-6">
          <Link href="/" className="inline-flex items-center px-1">
            <BlackstartLogo size="sm" subtitle="Governance Console" />
          </Link>

          <nav aria-label="Workspace modules">
            <div className="px-1 pb-2 font-mono text-[10px] tracking-widest text-[#52606D]">
              MODULES
            </div>
            <div className="divide-y divide-[#E6EBF0] border-t border-b border-[#E6EBF0]">
              {WORKSPACE_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={
                      isActive
                        ? "flex items-start gap-3 border-l-[3px] border-l-[#006CA8] bg-[#EAF4FB] px-3 py-3 text-[#00588A]"
                        : "flex items-start gap-3 border-l-[3px] border-l-transparent px-3 py-3 text-[#182026] transition-colors hover:bg-[#F4F5F3] hover:text-[#006CA8]"
                    }
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isActive ? "text-[#006CA8]" : "text-[#52606D]"
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <div className={`text-xs ${isActive ? "font-semibold" : "font-medium"}`}>
                        {item.label}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#52606D]">{item.sub}</div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <Link
              href="/"
              className="mt-4 flex items-center gap-2.5 px-2.5 py-2 text-xs text-[#52606D] transition-colors hover:text-[#006CA8]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Public Overview</span>
            </Link>
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-[#D5DCE3] pt-4">
          <div className="rounded-[3px] border border-[#D5DCE3] bg-[#F4F5F3] p-3">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#52606D]">
              <span>Signed in</span>
              {user?.isOrgAdmin === true && (
                <span className="rounded-[2px] border border-[#006CA8]/35 bg-[#EAF4FB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#00588A]">
                  Admin
                </span>
              )}
            </div>
            <div className="mt-1 truncate text-xs font-semibold text-[#182026]">
              {user?.fullName ?? "Executive Session"}
            </div>
            <div className="truncate font-mono text-[11px] text-[#52606D]">
              {user?.email ?? "Authenticated Tenant"}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void logout();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-[3px] border border-[#BFC8D1] bg-white px-3.5 py-2 text-xs font-medium text-[#52606D] transition-colors hover:border-[#C4322B]/50 hover:text-[#C4322B]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-[#D5DCE3] bg-[#F4F5F3] print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 lg:px-10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Toggle workspace menu"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-[#BFC8D1] bg-white text-[#182026] lg:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs text-[#52606D] md:flex">
                <Link href="/" className="text-[#006CA8] hover:underline">
                  Home
                </Link>
                <span aria-hidden="true">»</span>
                <span>Console</span>
                {activeWorkspaceItem !== undefined && (
                  <>
                    <span aria-hidden="true">»</span>
                    <span className="font-medium text-[#182026]">{activeWorkspaceItem.label}</span>
                  </>
                )}
              </nav>

              <span className="tabular-nums-mono text-xs text-[#52606D]">
                {manilaClock}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="rbac-role-select" className="sr-only">
                Active Governance View
              </label>
              <select
                id="rbac-role-select"
                value={activeRole}
                onChange={(event) => setActiveRole(event.target.value as BlackstartRole)}
                className="rounded-[3px] border border-[#BFC8D1] bg-white px-3 py-1.5 font-mono text-xs text-[#182026]"
              >
                {BLACKSTART_ROLES.map((entry) => (
                  <option key={entry.role} value={entry.role}>
                    {entry.badge}: {entry.role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {currentRoleMeta !== undefined && (
            <div className="border-t border-[#E6EBF0] bg-white px-5 py-1.5 text-xs text-[#52606D] lg:px-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="font-mono text-[#006CA8]">{currentRoleMeta.badge}</strong> —{" "}
                  {currentRoleMeta.scopeSummary}
                </span>
                <span className="tabular-nums-mono text-[11px]">
                  ERC BENCHMARK: 5.72% · CLUSTER 3: 8.25% · CLUSTER 4: 10.25%
                </span>
              </div>
            </div>
          )}

          {mobileMenuOpen && (
            <nav
              aria-label="Mobile workspace navigation"
              className="border-t border-[#D5DCE3] bg-white p-4 lg:hidden"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                {WORKSPACE_LINKS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={
                        isActive
                          ? "flex items-center gap-2.5 rounded-[3px] border border-[#006CA8] bg-[#EAF4FB] px-3 py-2.5 text-xs font-semibold text-[#00588A]"
                          : "flex items-center gap-2.5 rounded-[3px] border border-[#D5DCE3] bg-[#F4F5F3] px-3 py-2.5 text-xs text-[#182026]"
                      }
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#D5DCE3] pt-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#182026]">
                    <span className="truncate">{user?.fullName ?? "Executive Session"}</span>
                    {user?.isOrgAdmin === true && (
                      <span className="rounded-[2px] border border-[#006CA8]/35 bg-[#EAF4FB] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#00588A]">
                        Admin
                      </span>
                    )}
                  </div>
                  <div className="truncate font-mono text-[11px] text-[#52606D]">
                    {user?.email ?? "Authenticated Tenant"}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-[3px] border border-[#BFC8D1] bg-white px-3 py-2 text-xs text-[#52606D] hover:text-[#182026]"
                  >
                    Overview
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void logout();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#C4322B]/45 bg-[#FDF2F2] px-3 py-2 text-xs font-medium text-[#C4322B]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            </nav>
          )}
        </header>

        <div className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 lg:px-10 lg:py-10 print:max-w-none print:p-0">
          {children}
        </div>
      </div>
    </div>
  );
}
