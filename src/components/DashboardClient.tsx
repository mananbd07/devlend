"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  IndianRupee,
  LayoutDashboard,
  Lock,
  PlusCircle,
  ShieldCheck,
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
import type { BookingStatus } from "@/types/devlend";

type DashboardTab = "borrowing" | "lending";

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

  const activeTab: DashboardTab =
    tabByUser[activeUser.id] ??
    (activeUser.id === "priya" ? "lending" : "borrowing");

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

  const escrowHeldSum = useMemo(
    () =>
      currentBookings
        .filter((b) => b.depositStatus === "Held in Escrow")
        .reduce((acc, b) => acc + b.depositAmount, 0),
    [currentBookings]
  );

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

  const activeTrustReasoning = formatTrustReasoning(
    activeUser.trustScore,
    activeUser.completedReturns,
    activeUser.disputesCount ?? 0
  );

  const depositTier = calculateTrustDeposit(10000, activeUser.trustScore);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* User Trust & State Machine Banner */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                <LayoutDashboard className="h-3.5 w-3.5" />
                4-Stage Handover State Machine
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

          <div className="grid grid-cols-3 gap-2.5 sm:min-w-[390px]">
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
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Clean Returns
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900">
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
              <strong>Demo Tip:</strong> Copy a 6-digit Pickup or Return code as{" "}
              <strong>Arjun</strong>, then toggle to <strong>Priya</strong> to
              complete the checklist and verify handover.
            </span>
          </span>
          <button
            type="button"
            onClick={() =>
              switchRole(activeUser.id === "arjun" ? "priya" : "arjun")
            }
            className="shrink-0 self-start rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-800 transition-colors hover:bg-slate-100 sm:self-auto"
          >
            Switch to{" "}
            {activeUser.id === "arjun" ? "Priya (Lender)" : "Arjun (Borrower)"}
          </button>
        </div>
      </section>

      {/* Tabs + Status Filters */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "borrowing"}
            onClick={() => selectTab("borrowing")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === "borrowing"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>My Borrowing</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                activeTab === "borrowing"
                  ? "bg-indigo-500 text-white"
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
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === "lending"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>My Lending</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                activeTab === "lending"
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {lendingBookings.length}
            </span>
          </button>
        </div>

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
      </div>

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

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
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
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingHandoverCard
              key={booking.id}
              booking={booking}
              viewerRole={activeTab === "lending" ? "lender" : "borrower"}
            />
          ))}
        </div>
      )}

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
