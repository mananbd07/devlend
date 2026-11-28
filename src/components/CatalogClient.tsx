"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  X,
} from "lucide-react";
import {
  CATEGORY_META,
  CategoryBadge,
  ConditionBadge,
} from "@/components/CategoryBadge";
import { useDevLend } from "@/context/DevLendContext";
import { formatDateRange, isItemBookedOnDate } from "@/lib/dates";
import {
  calculateTrustDeposit,
  formatINR,
  formatTrustReasoning,
} from "@/lib/pricing";
import type { ItemCategory, UseCaseTag } from "@/types/devlend";

const ALL_CATEGORIES: ItemCategory[] = [
  "GPUs & Compute",
  "IoT & Robotics",
  "VR/AR",
  "QA Test Devices",
  "Creator Gear",
];

const USE_CASE_CHIPS: UseCaseTag[] = [
  "ML/AI",
  "Hackathon",
  "QA Testing",
  "Content",
];

export function CatalogClient() {
  const { state, activeUser, todayISO } = useDevLend();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    ItemCategory | "All"
  >("All");
  const [selectedUseCase, setSelectedUseCase] = useState<UseCaseTag | "All">(
    "All"
  );
  const [availabilityFilter, setAvailabilityFilter] = useState<
    "all" | "available"
  >("all");

  const impactStats = useMemo(() => {
    const itemById = new Map(state.items.map((item) => [item.id, item]));
    const availableCount = state.items.filter(
      (item) => !isItemBookedOnDate(state.bookings, item.id, todayISO)
    ).length;

    const qualifyingBookings = state.bookings.filter(
      (b) =>
        b.status === "Approved" ||
        b.status === "Active" ||
        b.status === "Returned"
    );

    const estimatedSavings = qualifyingBookings.reduce((sum, booking) => {
      const item = itemById.get(booking.itemId);
      if (!item) return sum;
      return sum + Math.max(0, item.retailPrice - booking.totalRent);
    }, 0);

    const verifiedHandoversCompleted = state.bookings.filter(
      (b) => b.status === "Returned"
    ).length;

    const activeInUseCount = state.bookings.filter(
      (b) => b.status === "Active"
    ).length;

    return {
      totalItems: state.items.length,
      availableCount,
      sharedLendsCount: qualifyingBookings.length,
      estimatedSavings,
      verifiedHandoversCompleted,
      activeInUseCount,
    };
  }, [state.items, state.bookings, todayISO]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: state.items.length };
    for (const cat of ALL_CATEGORIES) {
      counts[cat] = state.items.filter((i) => i.category === cat).length;
    }
    return counts;
  }, [state.items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (
        selectedUseCase !== "All" &&
        !item.useCaseTags.includes(selectedUseCase)
      ) {
        return false;
      }
      if (
        availabilityFilter === "available" &&
        isItemBookedOnDate(state.bookings, item.id, todayISO)
      ) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        item.title,
        item.category,
        item.location,
        item.ownerName,
        item.description,
        ...item.specs,
        ...item.useCaseTags,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [
    state.items,
    state.bookings,
    searchQuery,
    selectedCategory,
    selectedUseCase,
    availabilityFilter,
    todayISO,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCategory !== "All" ||
    selectedUseCase !== "All" ||
    availabilityFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedUseCase("All");
    setAvailabilityFilter("all");
  };

  const activeUserReasoning = formatTrustReasoning(
    activeUser.trustScore,
    activeUser.completedReturns,
    activeUser.disputesCount ?? 0
  );

  const activeUserDepositTier = calculateTrustDeposit(
    10000,
    activeUser.trustScore
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Compact Engineering Header & Community Impact Strip */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                4-Stage Verified Handover & Escrow
              </span>
              {activeUserDepositTier.tierKind === "discount" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <Sparkles className="h-3 w-3" />
                  {activeUserDepositTier.tierBadgeText}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              India&apos;s Tech-Hardware & Compute Lending Pool
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Borrow GPUs, robotics rigs, XR headsets, and QA device packs across
              Indian tech hubs. Active as{" "}
              <strong className="text-slate-900">{activeUser.name}</strong>{" "}
              <span className="font-mono text-xs text-slate-500">
                ({activeUserReasoning})
              </span>
              .
            </p>
          </div>

          {/* Home Page Impact Strip */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:min-w-[490px]">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Hardware Shared
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
                {impactStats.totalItems} Units
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {impactStats.availableCount} open today •{" "}
                {impactStats.sharedLendsCount} lends
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-3">
              <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                <TrendingUp className="h-3 w-3" />
                Savings vs. Buying New
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-900">
                {formatINR(impactStats.estimatedSavings)}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-700">
                Capex saved by community
              </p>
            </div>

            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                Verified Handovers
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-indigo-950">
                {impactStats.verifiedHandoversCompleted} Completed
              </p>
              <p className="mt-0.5 text-[11px] text-indigo-700">
                {impactStats.activeInUseCount} active in use now
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Smart Filtering Toolbar */}
      <section className="mb-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search RTX 4090, Jetson, Bengaluru, Pune, ML/AI, QA..."
              aria-label="Search hardware catalog"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Availability Toggle */}
          <div
            role="group"
            aria-label="Availability filter"
            className="flex shrink-0 items-center rounded-xl border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => setAvailabilityFilter("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                availabilityFilter === "all"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Availability
            </button>
            <button
              type="button"
              onClick={() => setAvailabilityFilter("available")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                availabilityFilter === "available"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Available Today
            </button>
          </div>

          <Link
            href="/list"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <PlusCircle className="h-4 w-4 text-indigo-300" />
            <span>List Your Gear</span>
          </Link>
        </div>

        {/* Category Pills + Use-Case Quick Chips */}
        <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedCategory === "All"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              All Categories ({categoryCounts.All})
            </button>
            {ALL_CATEGORIES.map((category) => {
              const Icon = CATEGORY_META[category].Icon;
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    setSelectedCategory(active ? "All" : category)
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{category}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "text-indigo-100" : "text-slate-400"
                    }`}
                  >
                    {categoryCounts[category] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3 w-3" />
              Use Case:
            </span>
            {USE_CASE_CHIPS.map((tag) => {
              const active = selectedUseCase === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedUseCase(active ? "All" : tag)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  {tag}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Results Header */}
      <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing{" "}
          <strong className="font-mono text-slate-900">
            {filteredItems.length}
          </strong>{" "}
          of {state.items.length} hardware listings
        </span>
        <span className="hidden sm:inline">
          Click any listing to inspect booked dates, trust deposit discount &
          Buy-vs-Borrow savings
        </span>
      </div>

      {/* Hardware Grid or Empty State */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Search className="mb-3 h-8 w-8 text-slate-300" />
          <h2 className="text-base font-semibold text-slate-900">
            No matching hardware found
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Try clearing one of your category, use-case, or availability filters,
            or list the hardware you need for the community.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const bookedToday = isItemBookedOnDate(
              state.bookings,
              item.id,
              todayISO
            );
            const activeBookingsForItem = state.bookings.filter(
              (b) =>
                b.itemId === item.id &&
                (b.status === "Approved" || b.status === "Active")
            );
            const nextBookedRange = activeBookingsForItem
              .slice()
              .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];

            const isOwnedByActiveUser = item.ownerId === activeUser.id;
            const ownerProfile = state.users[item.ownerId];
            const ownerScore = ownerProfile?.trustScore ?? item.ownerTrustScore;
            const depositCalc = calculateTrustDeposit(
              item.depositAmount,
              activeUser.trustScore
            );
            const { iconBgClass, Icon } = CATEGORY_META[item.category];

            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  {/* Card Top Metadata */}
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${iconBgClass}`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CategoryBadge category={item.category} />
                        <ConditionBadge condition={item.condition} />
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        bookedToday
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {bookedToday ? (
                        <>
                          <Clock className="h-3 w-3" />
                          Booked Today
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Available
                        </>
                      )}
                    </span>
                  </div>

                  {/* Title & Location */}
                  <Link href={`/items/${item.id}`} className="block">
                    <h2 className="text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-indigo-600">
                      {item.title}
                    </h2>
                  </Link>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{item.location}</span>
                  </div>

                  {/* Specs Dense List */}
                  <ul className="mt-3.5 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    {item.specs.slice(0, 4).map((spec) => (
                      <li
                        key={spec}
                        className="flex items-start gap-2 font-mono text-[11.5px] leading-tight text-slate-700"
                      >
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-indigo-500" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Use-Case Chips */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.useCaseTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Footer: INR Pricing, Retail Savings, Owner Trust & CTA */}
                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <div>
                      <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                        {formatINR(item.dailyRate)}
                      </span>
                      <span className="text-xs text-slate-500">/day</span>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1.5 font-mono text-xs font-semibold text-slate-800">
                        {depositCalc.tierKind === "discount" && (
                          <span className="text-[11px] font-normal text-slate-400 line-through">
                            {formatINR(depositCalc.baseDeposit)}
                          </span>
                        )}
                        <span>{formatINR(depositCalc.finalDeposit)} deposit</span>
                      </div>
                      <p className="text-[10px] text-emerald-700">
                        {depositCalc.tierKind === "discount"
                          ? "30% Trust discount"
                          : "Refundable escrow"}
                      </p>
                    </div>
                  </div>

                  {/* Buy vs Borrow hint */}
                  <div className="mb-2.5 flex items-center justify-between rounded-lg border border-emerald-200/60 bg-emerald-50/50 px-2.5 py-1 text-[11px] text-emerald-800">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <IndianRupee className="h-3 w-3" />
                      Retail: {formatINR(item.retailPrice)}
                    </span>
                    <span className="font-mono font-semibold">
                      Save ~{Math.round(((item.retailPrice - item.dailyRate * 3) / item.retailPrice) * 100)}% (3d)
                    </span>
                  </div>

                  {nextBookedRange && (
                    <div className="mb-3 flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                      <CalendarCheck className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                      <span className="truncate">
                        Reserved:{" "}
                        <strong className="font-mono text-slate-800">
                          {formatDateRange(
                            nextBookedRange.startDate,
                            nextBookedRange.endDate
                          )}
                        </strong>
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-medium text-slate-700">
                        {item.ownerName}
                      </span>
                      {isOwnedByActiveUser && (
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700">
                          You
                        </span>
                      )}
                      <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                        <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                        {ownerScore.toFixed(ownerScore % 1 === 0 ? 1 : 2)}
                      </span>
                    </div>

                    <Link
                      href={`/items/${item.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-600"
                    >
                      <span>
                        {isOwnedByActiveUser ? "View Listing" : "Check & Book"}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
