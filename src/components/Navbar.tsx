"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Cpu,
  LayoutDashboard,
  Package,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useDevLend } from "@/context/DevLendContext";
import { formatTrustReasoning } from "@/lib/pricing";

function NavLinksInner() {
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
    <nav aria-label="Primary navigation" className="flex items-center gap-1">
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
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
            {typeof item.badge === "number" && item.badge > 0 && (
              <span
                className={`ml-0.5 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none ${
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
  const arjun = state.users.arjun;
  const priya = state.users.priya;
  const nimbus = state.users["user-nimbus"];

  const activeTrustReasoning = formatTrustReasoning(
    activeUser.trustScore,
    activeUser.completedReturns,
    activeUser.disputesCount ?? 0
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:flex-nowrap">
        {/* Left: Brand + Primary Nav */}
        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 text-slate-900 transition-opacity hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
              <Cpu className="h-4 w-4 text-indigo-400" />
            </span>
            <span className="text-base font-bold tracking-tight">DevLend</span>
          </Link>

          <Suspense fallback={<NavLinksFallback />}>
            <NavLinksInner />
          </Suspense>
        </div>

        {/* Right: 3-Way Role Switcher + Trust Reasoning + Reset */}
        <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
          <div
            role="group"
            aria-label="Instant Demo Role Switcher"
            className="flex items-center rounded-xl border border-slate-200 bg-slate-100/90 p-1"
          >
            <button
              type="button"
              onClick={() => switchRole("arjun")}
              title={`Arjun (Borrower) • ${formatTrustReasoning(
                arjun.trustScore,
                arjun.completedReturns,
                arjun.disputesCount ?? 0
              )}`}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium transition-all ${
                state.activeUserId === "arjun"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  state.activeUserId === "arjun"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-300 text-slate-700"
                }`}
              >
                AM
              </span>
              <span className="font-semibold">Arjun</span>
              <span className="hidden items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 md:inline-flex">
                <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" />
                {arjun.trustScore.toFixed(arjun.trustScore % 1 === 0 ? 1 : 2)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => switchRole("priya")}
              title={`Priya (Lender) • ${formatTrustReasoning(
                priya.trustScore,
                priya.completedReturns,
                priya.disputesCount ?? 0
              )}`}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium transition-all ${
                state.activeUserId === "priya"
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  state.activeUserId === "priya"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-300 text-slate-700"
                }`}
              >
                PN
              </span>
              <span className="font-semibold">Priya</span>
              <span className="hidden items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 md:inline-flex">
                <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" />
                {priya.trustScore.toFixed(1)}
              </span>
            </button>

            {nimbus && (
              <button
                type="button"
                onClick={() => switchRole("user-nimbus")}
                title={`Nimbus Labs (Company / Enterprise) • ${formatTrustReasoning(
                  nimbus.trustScore,
                  nimbus.completedReturns,
                  nimbus.disputesCount ?? 0
                )}`}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium transition-all ${
                  state.activeUserId === "user-nimbus"
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-indigo-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                    state.activeUserId === "user-nimbus"
                      ? "bg-slate-900 text-indigo-300"
                      : "bg-slate-300 text-slate-700"
                  }`}
                >
                  <Building2 className="h-3 w-3" />
                </span>
                <span className="font-semibold">Nimbus Labs</span>
                <span className="hidden rounded border border-indigo-200 bg-indigo-50 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase text-indigo-700 2xl:inline">
                  B2B
                </span>
                <span className="hidden items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 md:inline-flex">
                  <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" />
                  {nimbus.trustScore.toFixed(2)}
                </span>
              </button>
            )}
          </div>

          {/* Visible Trust Score Reasoning */}
          <div className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 font-mono text-[11px] font-medium text-emerald-900 xl:flex">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{activeTrustReasoning}</span>
          </div>

          <button
            type="button"
            onClick={resetDemoData}
            title="Reset localStorage to initial seeded state"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline 2xl:hidden">Reset</span>
            <span className="hidden 2xl:inline">Reset Demo Data</span>
          </button>
        </div>
      </div>
    </header>
  );
}
