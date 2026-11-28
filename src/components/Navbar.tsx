"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Cpu,
  LayoutDashboard,
  Menu,
  Package,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { useDevLend } from "@/context/DevLendContext";
import { formatTrustReasoning } from "@/lib/pricing";

function NavLinksInner({
  variant = "desktop",
  onNavigate,
}: {
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { state } = useDevLend();

  const actionableCount = state.bookings.filter((b) => {
    if (b.ownerId === state.activeUserId) {
      return (
        b.status === "Pending" ||
        b.status === "Approved" ||
        b.status === "Active"
      );
    }
    if (b.borrowerId === state.activeUserId) {
      return b.status === "Approved" || b.status === "Active";
    }
    return false;
  }).length;

  const links = [
    { href: "/", label: "Catalog", icon: Package },
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      badge: actionableCount,
    },
    { href: "/list", label: "List Hardware", icon: PlusCircle },
  ];

  return (
    <nav
      aria-label={
        variant === "mobile" ? "Mobile navigation" : "Primary navigation"
      }
      className={
        variant === "mobile"
          ? "flex flex-col gap-1"
          : "flex items-center gap-1"
      }
    >
      {links.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/" || pathname.startsWith("/items")
            : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:py-1.5 ${
              variant === "mobile" ? "w-full justify-between" : ""
            } ${
              isActive
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {typeof item.badge === "number" && item.badge > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none ${
                  isActive
                    ? "bg-indigo-500 text-white"
                    : "bg-indigo-100 text-indigo-700"
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function NavLinksFallback() {
  return (
    <div className="flex items-center gap-1">
      <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-sm font-medium text-slate-500">
        Catalog
      </span>
      <span className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500">
        Dashboard
      </span>
      <span className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500">
        List Hardware
      </span>
    </div>
  );
}

export function Navbar() {
  const { state, activeUser, switchRole, resetDemoData } = useDevLend();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const arjun = state.users.arjun;
  const priya = state.users.priya;
  const nimbus = state.users["user-nimbus"];

  const activeTrustReasoning = formatTrustReasoning(
    activeUser.trustScore,
    activeUser.completedReturns,
    activeUser.disputesCount ?? 0
  );

  const roleItems = [
    {
      id: "arjun" as const,
      label: "Arjun",
      desktopExtra: "",
      title: `Arjun (Borrower) • ${formatTrustReasoning(
        arjun.trustScore,
        arjun.completedReturns,
        arjun.disputesCount ?? 0
      )}`,
      score: arjun.trustScore.toFixed(arjun.trustScore % 1 === 0 ? 1 : 2),
      activeDotClass: "bg-indigo-600 text-white",
      ringClass: "ring-slate-200/80",
      isCompany: false,
      initials: "AM",
    },
    {
      id: "priya" as const,
      label: "Priya",
      desktopExtra: "",
      title: `Priya (Lender) • ${formatTrustReasoning(
        priya.trustScore,
        priya.completedReturns,
        priya.disputesCount ?? 0
      )}`,
      score: priya.trustScore.toFixed(1),
      activeDotClass: "bg-emerald-600 text-white",
      ringClass: "ring-slate-200/80",
      isCompany: false,
      initials: "PN",
    },
    ...(nimbus
      ? [
          {
            id: "user-nimbus" as const,
            label: "Nimbus",
            desktopExtra: "Labs",
            title: `Nimbus Labs (Company / Enterprise) • ${formatTrustReasoning(
              nimbus.trustScore,
              nimbus.completedReturns,
              nimbus.disputesCount ?? 0
            )}`,
            score: nimbus.trustScore.toFixed(2),
            activeDotClass: "bg-slate-900 text-indigo-300",
            ringClass: "ring-indigo-200",
            isCompany: true,
            initials: "NL",
          },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Primary Top Row */}
        <div className="flex h-14 items-center justify-between gap-2">
          {/* Left: Brand + Desktop Nav Links */}
          <div className="flex min-w-0 items-center gap-3 xl:gap-4">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex shrink-0 items-center gap-2 text-slate-900 transition-opacity hover:opacity-90"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
                <Cpu className="h-4 w-4 text-indigo-400" />
              </span>
              <span className="text-base font-bold tracking-tight">
                DevLend
              </span>
            </Link>

            <div className="hidden lg:block">
              <Suspense fallback={<NavLinksFallback />}>
                <NavLinksInner variant="desktop" />
              </Suspense>
            </div>
          </div>

          {/* Right (Desktop lg+): Compact Role Switcher + 2xl Trust Pill + Reset */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <div
              role="group"
              aria-label="Instant Demo Role Switcher"
              className="flex items-center rounded-xl border border-slate-200 bg-slate-100/90 p-1"
            >
              {roleItems.map((role) => {
                const isActive = state.activeUserId === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => switchRole(role.id)}
                    title={role.title}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium transition-all ${
                      isActive
                        ? `bg-white text-slate-900 shadow-xs ring-1 ${role.ringClass}`
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        isActive
                          ? role.activeDotClass
                          : "bg-slate-300 text-slate-700"
                      }`}
                    >
                      {role.isCompany ? (
                        <Building2 className="h-3 w-3" />
                      ) : (
                        role.initials
                      )}
                    </span>
                    <span className="font-semibold">
                      {role.label}
                      {role.desktopExtra && (
                        <span className="hidden 2xl:inline">
                          {" "}
                          {role.desktopExtra}
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                      <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" />
                      {role.score}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Trust reasoning pill only on ultra-wide 2xl screens to avoid 1280px overflow */}
            <div className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 font-mono text-[11px] font-medium text-emerald-900 2xl:flex">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{activeTrustReasoning}</span>
            </div>

            <button
              type="button"
              onClick={resetDemoData}
              title="Reset localStorage to initial seeded state"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span className="2xl:hidden">Reset</span>
              <span className="hidden 2xl:inline">Reset Demo Data</span>
            </button>
          </div>

          {/* Right (Mobile < lg): Active role badge + Hamburger Toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
              <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
              {activeUser.trustScore.toFixed(
                activeUser.trustScore % 1 === 0 ? 1 : 2
              )}
            </span>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              {mobileMenuOpen ? (
                <X className="h-4.5 w-4.5" />
              ) : (
                <Menu className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Segmented Role Switcher Bar (< lg) */}
        <div className="pb-2.5 lg:hidden">
          <div
            role="group"
            aria-label="Mobile Demo Role Switcher"
            className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100/90 p-1"
          >
            {roleItems.map((role) => {
              const isActive = state.activeUserId === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => switchRole(role.id)}
                  className={`flex min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs font-medium transition-all ${
                    isActive
                      ? `bg-white text-slate-900 shadow-xs ring-1 ${role.ringClass}`
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                      isActive
                        ? role.activeDotClass
                        : "bg-slate-300 text-slate-700"
                    }`}
                  >
                    {role.isCompany ? (
                      <Building2 className="h-2.5 w-2.5" />
                    ) : (
                      role.initials
                    )}
                  </span>
                  <span className="truncate font-semibold">{role.label}</span>
                  <span className="font-mono text-[10px] text-emerald-700">
                    {role.score}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Collapsible Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-slate-200 py-3 lg:hidden">
            <Suspense fallback={<NavLinksFallback />}>
              <NavLinksInner
                variant="mobile"
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </Suspense>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                {activeTrustReasoning}
              </span>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setMobileMenuOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
