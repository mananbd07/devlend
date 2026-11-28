"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Cpu,
  IndianRupee,
  LayoutDashboard,
  Lock,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { BookingHandoverCard } from "@/components/BookingHandoverCard";
import { CategoryBadge } from "@/components/CategoryBadge";
import { useDevLend } from "@/context/DevLendContext";
import {
  calculateTrustDeposit,
  formatINR,
  formatTrustReasoning,
} from "@/lib/pricing";
import type { BookingStatus, DepartmentTag } from "@/types/devlend";

type DashboardTab = "enterprise" | "borrowing" | "lending";

const DEPARTMENTS: DepartmentTag[] = ["ML", "QA", "Design", "Infra"];

const STATUS_FILTERS: (BookingStatus | "All")[] = [
  "All",
  "Pending",
  "Approved",
  "Active",
  "Returned",
  "Declined",
];

export function DashboardClient() {
  const { state, activeUser, switchRole } = useDevLend();
  const [tabByUser, setTabByUser] = useState<Record<string, DashboardTab>>({});
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "All">(
    "All"
  );

  const isCompany = activeUser.accountType === "company";

  const defaultTabForUser: DashboardTab = isCompany
    ? "enterprise"
    : activeUser.id === "priya"
    ? "lending"
    : "borrowing";

  const rawSelectedTab = tabByUser[activeUser.id] ?? defaultTabForUser;
  const activeTab: DashboardTab =
    !isCompany && rawSelectedTab === "enterprise"
      ? defaultTabForUser
      : rawSelectedTab;

  const selectTab = (tab: DashboardTab) => {
    setTabByUser((prev) => ({ ...prev, [activeUser.id]: tab }));
    setStatusFilter("All");
  };

  const borrowingBookings = useMemo(
    () => state.bookings.filter((b) => b.borrowerId === activeUser.id),
    [state.bookings, activeUser.id]
  );

  const lendingBookings = useMemo(
    () => state.bookings.filter((b) => b.ownerId === activeUser.id),
    [state.bookings, activeUser.id]
  );

  const myListedItems = useMemo(
    () => state.items.filter((i) => i.ownerId === activeUser.id),
    [state.items, activeUser.id]
  );

  const currentBookings =
    activeTab === "borrowing" ? borrowingBookings : lendingBookings;

  const filteredBookings = useMemo(() => {
    if (statusFilter === "All") return currentBookings;
    return currentBookings.filter((b) => b.status === statusFilter);
  }, [currentBookings, statusFilter]);

  const escrowHeldSum = useMemo(() => {
    const scope =
      activeTab === "enterprise"
        ? [...borrowingBookings, ...lendingBookings]
        : currentBookings;
    return scope
      .filter((b) => b.depositStatus === "Held in Escrow")
      .reduce((acc, b) => acc + b.depositAmount, 0);
  }, [activeTab, borrowingBookings, lendingBookings, currentBookings]);

  const lenderMetrics = useMemo(() => {
    const completed = lendingBookings.filter((b) => b.status === "Returned");
    const active = lendingBookings.filter(
      (b) => b.status === "Active" || b.status === "Approved"
    );
    const pending = lendingBookings.filter((b) => b.status === "Pending");

    const earnedThisMonth = completed.reduce((sum, b) => sum + b.totalRent, 0);
    const inFlightRent = active.reduce((sum, b) => sum + b.totalRent, 0);

    return {
      earnedThisMonth,
      inFlightRent,
      activeCount: active.length,
      completedCount: completed.length,
      pendingCount: pending.length,
    };
  }, [lendingBookings]);

  // Enterprise B2B Fleet Utilization & Spend Metrics
  const enterpriseMetrics = useMemo(() => {
    const totalOwned = myListedItems.length;
    const inUseItemIds = new Set(
      state.bookings
        .filter(
          (b) =>
            b.ownerId === activeUser.id &&
            (b.status === "Active" || b.status === "Approved")
        )
        .map((b) => b.itemId)
    );
    const inUseDevices = myListedItems.filter((item) =>
      inUseItemIds.has(item.id)
    );
    const idleDevices = myListedItems.filter(
      (item) => !inUseItemIds.has(item.id)
    );
    const inUseCount = inUseDevices.length;
    const idleCount = idleDevices.length;
    const idlePercent =
      totalOwned > 0 ? Math.round((idleCount / totalOwned) * 100) : 0;
    const idleDailyPotential = idleDevices.reduce(
      (sum, item) => sum + item.dailyRate,
      0
    );

    const activeCompanyBorrows = borrowingBookings.filter(
      (b) => b.status !== "Declined"
    );

    const spendByDepartment = DEPARTMENTS.map((dept) => {
      const deptBookings = activeCompanyBorrows.filter(
        (b) => b.department === dept
      );
      const totalSpend = deptBookings.reduce((sum, b) => sum + b.totalRent, 0);
      return {
        department: dept,
        count: deptBookings.length,
        totalSpend,
      };
    });

    const totalTeamBookings = spendByDepartment.reduce(
      (sum, r) => sum + r.count,
      0
    );
    const totalTeamSpend = spendByDepartment.reduce(
      (sum, r) => sum + r.totalSpend,
      0
    );

    const qualifyingLends = lendingBookings.filter(
      (b) =>
        b.status === "Approved" ||
        b.status === "Active" ||
        b.status === "Returned"
    );
    const totalEarnedLending = qualifyingLends.reduce(
      (sum, b) => sum + b.totalRent,
      0
    );
    const totalSpendBorrowing = activeCompanyBorrows.reduce(
      (sum, b) => sum + b.totalRent,
      0
    );
    const netHardwareBalance = totalEarnedLending - totalSpendBorrowing;
    const offsetPercent =
      totalSpendBorrowing > 0
        ? Math.min(
            100,
            Math.round((totalEarnedLending / totalSpendBorrowing) * 100)
          )
        : totalEarnedLending > 0
        ? 100
        : 0;
    const maxComparisonScale = Math.max(
      1,
      totalEarnedLending,
      totalSpendBorrowing
    );
    const earnedBarPercent =
      totalEarnedLending > 0
        ? Math.max(4, Math.round((totalEarnedLending / maxComparisonScale) * 100))
        : 0;
    const spendBarPercent =
      totalSpendBorrowing > 0
        ? Math.max(4, Math.round((totalSpendBorrowing / maxComparisonScale) * 100))
        : 0;

    return {
      totalOwned,
      inUseCount,
      idleCount,
      idlePercent,
      idleDevices,
      idleDailyPotential,
      spendByDepartment,
      totalTeamBookings,
      totalTeamSpend,
      qualifyingLendsCount: qualifyingLends.length,
      companyBookingsCount: activeCompanyBorrows.length,
      totalEarnedLending,
      totalSpendBorrowing,
      netHardwareBalance,
      offsetPercent,
      earnedBarPercent,
      spendBarPercent,
    };
  }, [
    myListedItems,
    state.bookings,
    activeUser.id,
    borrowingBookings,
    lendingBookings,
  ]);

  const activeTrustReasoning = formatTrustReasoning(
    activeUser.trustScore,
    activeUser.completedReturns,
    activeUser.disputesCount ?? 0
  );

  const depositTier = calculateTrustDeposit(10000, activeUser.trustScore);

  const nextSwitchTarget: { id: "arjun" | "priya" | "user-nimbus"; label: string } =
    activeUser.id === "arjun"
      ? { id: "priya", label: "Priya (Lender)" }
      : activeUser.id === "priya"
      ? { id: "user-nimbus", label: "Nimbus Labs (B2B)" }
      : { id: "arjun", label: "Arjun (Borrower)" };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* User Trust & State Machine Banner */}
      <section className="mb-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {isCompany ? (
                  <Building2 className="h-3.5 w-3.5" />
                ) : (
                  <LayoutDashboard className="h-3.5 w-3.5" />
                )}
                {isCompany
                  ? "Enterprise B2B Fleet & Cost Center Mode"
                  : "4-Stage Handover State Machine"}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                {activeUser.roleLabel}
              </span>
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-800">
                {activeTrustReasoning}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {activeUser.name}&apos;s Trust & Escrow Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {activeUser.headline} •{" "}
              <span className="font-medium text-emerald-700">
                {depositTier.tierBadgeText}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:min-w-[390px] sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-700">
                Trust Score
              </p>
              <p className="mt-0.5 flex items-center gap-1 font-mono text-lg font-bold text-emerald-900">
                <Star className="h-4 w-4 fill-emerald-600 text-emerald-600" />
                {activeUser.trustScore.toFixed(
                  activeUser.trustScore % 1 === 0 ? 1 : 2
                )}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/90 bg-slate-900 px-3.5 py-2.5 text-white shadow-xs">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
                Clean Returns
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {activeUser.completedReturns}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-amber-700">
                Escrow Held
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-900">
                {formatINR(escrowHeldSum)}
              </p>
            </div>
          </div>
        </div>

        {/* Fast Demo Handshake Hint */}
        <div className="mt-4 flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 sm:flex-row sm:items-center">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>
              <strong>Demo Tip:</strong> Toggle between{" "}
              <strong>Arjun (Borrower)</strong>, <strong>Priya (Lender)</strong>
              , and <strong>Nimbus Labs (Enterprise)</strong> in the navbar to
              test both individual handovers and B2B cost centers.
            </span>
          </span>
          <button
            type="button"
            onClick={() => switchRole(nextSwitchTarget.id)}
            className="shrink-0 self-start rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-800 transition-colors hover:bg-slate-100 sm:self-auto"
          >
            Switch to {nextSwitchTarget.label}
          </button>
        </div>
      </section>

      {/* Tabs + Status Filters */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div
          key={activeUser.id}
          role="tablist"
          aria-label="Dashboard sections"
          className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
        >
          {isCompany && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "enterprise"}
              onClick={() => selectTab("enterprise")}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
                activeTab === "enterprise"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Building2
                className={`h-3.5 w-3.5 ${
                  activeTab === "enterprise"
                    ? "text-indigo-200"
                    : "text-indigo-600"
                }`}
              />
              <span>Enterprise Fleet &amp; Spend</span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "borrowing"}
            onClick={() => selectTab("borrowing")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
              activeTab === "borrowing"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>My Borrowing</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                activeTab === "borrowing"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {borrowingBookings.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "lending"}
            onClick={() => selectTab("lending")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
              activeTab === "lending"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>My Lending</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                activeTab === "lending"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {lendingBookings.length}
            </span>
          </button>
        </div>

        {activeTab !== "enterprise" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((status) => {
              const count =
                status === "All"
                  ? currentBookings.length
                  : currentBookings.filter((b) => b.status === status).length;
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {status}{" "}
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "text-indigo-100" : "text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ENTERPRISE B2B TAB: MONTHLY ECONOMICS + FLEET UTILIZATION & TEAM SPEND */}
      {isCompany && activeTab === "enterprise" && (
        <div className="space-y-6">
          {/* Monthly Hardware Economics: Earned vs. Spend Comparison Strip */}
          <section
            aria-label="Monthly Hardware Economics: Earned vs. Spend"
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md sm:p-6"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <TrendingUp className="h-4.5 w-4.5 text-emerald-600" />
                  Monthly Hardware Economics: Earned vs. Spend
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Real-time P&amp;L offset across {activeUser.name}&apos;s
                  lending revenue and team hardware borrowing
                </p>
              </div>
              {enterpriseMetrics.netHardwareBalance < 0 ? (
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
                  {enterpriseMetrics.offsetPercent}% offset by lending
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
                  100% spend offset
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 border-b border-slate-100 pb-4 md:grid-cols-3">
              {/* Column 1: Earned from Lending */}
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Earned from Lending
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                  +{formatINR(enterpriseMetrics.totalEarnedLending)}
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  {enterpriseMetrics.qualifyingLendsCount} active/completed lend
                  {enterpriseMetrics.qualifyingLendsCount === 1 ? "" : "s"}
                </p>
              </div>

              {/* Column 2: Spent on Borrowing */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Spent on Borrowing
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-indigo-700">
                  -{formatINR(enterpriseMetrics.totalSpendBorrowing)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {enterpriseMetrics.companyBookingsCount} team booking
                  {enterpriseMetrics.companyBookingsCount === 1 ? "" : "s"}
                </p>
              </div>

              {/* Column 3: Net Monthly Balance */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Net Monthly Balance
                </p>
                {enterpriseMetrics.netHardwareBalance >= 0 ? (
                  <>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                      +{formatINR(enterpriseMetrics.netHardwareBalance)} Net
                      Surplus
                    </p>
                    <p className="mt-1 text-xs font-medium text-emerald-700">
                      Idle fleet covered 100% of team spend
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                      {formatINR(
                        Math.abs(enterpriseMetrics.netHardwareBalance)
                      )}{" "}
                      Net Spend
                    </p>
                    <div className="mt-1.5">
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                        {enterpriseMetrics.offsetPercent}% offset by lending
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Slim Side-by-Side Comparison Bar */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-emerald-700">
                    Earned (Lending)
                  </span>
                  <span className="font-mono font-semibold text-slate-700">
                    {formatINR(enterpriseMetrics.totalEarnedLending)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${enterpriseMetrics.earnedBarPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-indigo-700">
                    Spend (Borrowing)
                  </span>
                  <span className="font-mono font-semibold text-slate-700">
                    {formatINR(enterpriseMetrics.totalSpendBorrowing)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${enterpriseMetrics.spendBarPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Card 1: Fleet Utilization Card */}
            <section
              aria-label="Fleet Utilization Card"
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <Cpu className="h-4.5 w-4.5 text-indigo-600" />
                      Fleet Utilization
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Live utilization of {activeUser.name}&apos;s listed
                      hardware inventory
                    </p>
                  </div>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-800">
                    {enterpriseMetrics.idlePercent}% Idle
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      Total Owned
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                      {enterpriseMetrics.totalOwned}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3">
                    <p className="text-[11px] font-medium text-emerald-700">
                      In Use
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-900">
                      {enterpriseMetrics.inUseCount}
                    </p>
                    <p className="text-[10px] text-emerald-700">
                      Active / Approved
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
                    <p className="text-[11px] font-medium text-amber-800">
                      Idle Devices
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-950">
                      {enterpriseMetrics.idleCount}
                    </p>
                  </div>
                </div>

                {/* Idle % Progress Bar */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">
                      Idle Capacity Share
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {enterpriseMetrics.idlePercent}% ({enterpriseMetrics.idleCount} of{" "}
                      {enterpriseMetrics.totalOwned} devices idle)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${enterpriseMetrics.idlePercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Monetize Idle Hardware Callout */}
              <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
                <div className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    {enterpriseMetrics.idleCount > 0 ? (
                      <>
                        <p className="font-semibold">
                          {enterpriseMetrics.idleCount} idle device
                          {enterpriseMetrics.idleCount === 1 ? "" : "s"} ready
                          to monetize (up to{" "}
                          <span className="font-mono">
                            {formatINR(enterpriseMetrics.idleDailyPotential)}
                            /day
                          </span>
                          )
                        </p>
                        <p className="mt-1 text-indigo-800">
                          Available now:{" "}
                          {enterpriseMetrics.idleDevices
                            .map((d) => d.title)
                            .join(" • ")}
                        </p>
                      </>
                    ) : (
                      <p className="font-semibold">
                        100% of your company fleet is currently allocated or
                        booked!
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Card 2: Spend This Month by Team Table */}
            <section
              aria-label="Spend This Month by Team"
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <IndianRupee className="h-4.5 w-4.5 text-emerald-600" />
                      Spend This Month by Team
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Company bookings grouped by internal cost center tag
                    </p>
                  </div>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <span>Book for Team</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">
                          Team / Cost Center
                        </th>
                        <th className="px-4 py-2.5 text-right font-semibold">
                          Bookings
                        </th>
                        <th className="px-4 py-2.5 text-right font-semibold">
                          Total Spend (₹)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {enterpriseMetrics.spendByDepartment.map((row) => (
                        <tr key={row.department} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            <span className="inline-flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-indigo-500" />
                              {row.department} Team
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                            {row.count}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                            {formatINR(row.totalSpend)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-slate-50 font-bold text-slate-900">
                      <tr>
                        <td className="px-4 py-2.5">Total Monthly Spend</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {enterpriseMetrics.totalTeamBookings}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                          {formatINR(enterpriseMetrics.totalTeamSpend)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Switch to <strong>My Borrowing</strong> or{" "}
                  <strong>My Lending</strong> to run 4-stage handover codes.
                </span>
                <button
                  type="button"
                  onClick={() => selectTab("lending")}
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  View Handovers →
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Lender Earnings Card (My Lending Tab) */}
      {activeTab === "lending" && (
        <section
          aria-label="Lender Earnings Summary"
          className="mb-5 grid grid-cols-1 gap-3 rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-emerald-50/80 via-white to-indigo-50/50 p-5 shadow-xs sm:grid-cols-3"
        >
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <IndianRupee className="h-3.5 w-3.5" />
              Earned This Month
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {formatINR(lenderMetrics.earnedThisMonth)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Settled from {lenderMetrics.completedCount} verified return
              {lenderMetrics.completedCount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="border-t border-slate-200/70 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700">
              <TrendingUp className="h-3.5 w-3.5" />
              Active / Completed Lends
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
              {lenderMetrics.activeCount} Active •{" "}
              {lenderMetrics.completedCount} Completed
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {lenderMetrics.pendingCount} pending approval •{" "}
              {formatINR(lenderMetrics.inFlightRent)} in-flight rent
            </p>
          </div>

          <div className="border-t border-slate-200/70 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Listed Hardware Pool
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
              {myListedItems.length} Tech Units
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Escrow-backed at {activeUser.location}
            </p>
          </div>
        </section>
      )}

      {/* Bookings List (My Borrowing / My Lending) */}
      {activeTab !== "enterprise" &&
        (filteredBookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Lock className="mx-auto mb-3 h-7 w-7 text-slate-300" />
            <h2 className="text-base font-semibold text-slate-900">
              No {statusFilter === "All" ? "" : `${statusFilter} `}
              {activeTab === "borrowing"
                ? "borrowing requests"
                : "lending handovers"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {activeTab === "borrowing"
                ? "Browse the hardware catalog to reserve GPUs, robotics kits, or test devices."
                : "List your hardware or wait for community members to submit booking requests."}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Link
                href={activeTab === "borrowing" ? "/" : "/list"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                {activeTab === "borrowing" ? (
                  <>
                    <span>Explore Catalog</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>List Hardware</span>
                  </>
                )}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredBookings.map((booking) => (
              <BookingHandoverCard
                key={booking.id}
                booking={booking}
                viewerRole={activeTab === "lending" ? "lender" : "borrower"}
              />
            ))}
          </div>
        ))}

      {/* Active User's Owned Hardware Inventory (shown on My Lending tab) */}
      {activeTab === "lending" && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Cpu className="h-4 w-4 text-indigo-600" />
              {activeUser.shortName}&apos;s Listed Hardware ({myListedItems.length})
            </h2>
            <Link
              href="/list"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add New Listing
            </Link>
          </div>

          {myListedItems.length === 0 ? (
            <p className="text-xs text-slate-500">
              {activeUser.shortName} hasn&apos;t listed any gear yet.{" "}
              <Link
                href="/list"
                className="font-semibold text-indigo-600 underline"
              >
                List an item now
              </Link>
              .
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {myListedItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/items/${item.id}`}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-indigo-300 hover:bg-white"
                >
                  <div>
                    <CategoryBadge category={item.category} />
                    <p className="mt-2 text-xs font-bold text-slate-900">
                      {item.title}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between font-mono text-xs text-slate-600">
                    <span>{formatINR(item.dailyRate)}/day</span>
                    <span>{formatINR(item.depositAmount)} base escrow</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
