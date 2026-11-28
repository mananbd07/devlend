"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Info,
  Lock,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import {
  BookingStatusBadge,
  CategoryBadge,
  ConditionBadge,
} from "@/components/CategoryBadge";
import { useDevLend } from "@/context/DevLendContext";
import {
  addDaysISO,
  countRentalDays,
  findBookingConflicts,
  formatDateRange,
  formatShortDate,
} from "@/lib/dates";
import {
  calculateTrustDeposit,
  formatINR,
  formatTrustReasoning,
} from "@/lib/pricing";
import type { DepartmentTag } from "@/types/devlend";

const DEPARTMENTS: DepartmentTag[] = ["ML", "QA", "Design", "Infra"];

export function ItemDetailClient({ itemId }: { itemId: string }) {
  const { state, activeUser, todayISO, createBooking, pushToast } =
    useDevLend();

  const item = useMemo(
    () => state.items.find((i) => i.id === itemId),
    [state.items, itemId]
  );

  const itemBookings = useMemo(
    () =>
      state.bookings
        .filter((b) => b.itemId === itemId)
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [state.bookings, itemId]
  );

  const lockingBookings = useMemo(
    () =>
      itemBookings.filter(
        (b) => b.status === "Approved" || b.status === "Active"
      ),
    [itemBookings]
  );

  const pendingBookings = useMemo(
    () => itemBookings.filter((b) => b.status === "Pending"),
    [itemBookings]
  );

  const [customDates, setCustomDates] = useState<{
    start: string;
    end: string;
  } | null>(null);
  const [purposeNote, setPurposeNote] = useState("");
  const [department, setDepartment] = useState<DepartmentTag>("ML");
  const [annualDaysNeeded, setAnnualDaysNeeded] = useState(7);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedBookingId, setSubmittedBookingId] = useState<string | null>(
    null
  );

  const defaultWindow = useMemo(() => {
    if (!item) return { start: todayISO, end: addDaysISO(todayISO, 1) };
    let candidate = todayISO;
    for (let i = 0; i < 30; i += 1) {
      const testStart = addDaysISO(todayISO, i);
      const testEnd = addDaysISO(testStart, 1);
      const conflicts = findBookingConflicts(
        state.bookings,
        item.id,
        testStart,
        testEnd
      );
      if (conflicts.length === 0) {
        candidate = testStart;
        break;
      }
    }
    return { start: candidate, end: addDaysISO(candidate, 1) };
  }, [item, state.bookings, todayISO]);

  const startDate = customDates?.start ?? defaultWindow.start;
  const endDate = customDates?.end ?? defaultWindow.end;

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 shadow-xs">
          <Cpu className="mx-auto mb-3 h-8 w-8 text-slate-400" />
          <h1 className="text-xl font-bold text-slate-900">
            Hardware listing not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This item may have been removed after resetting demo data.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = item.ownerId === activeUser.id;
  const ownerProfile = state.users[item.ownerId];
  const ownerTrust = ownerProfile?.trustScore ?? item.ownerTrustScore;
  const ownerReturns = ownerProfile?.completedReturns ?? 10;
  const ownerDisputes = ownerProfile?.disputesCount ?? 0;

  const depositCalc = calculateTrustDeposit(
    item.depositAmount,
    activeUser.trustScore
  );

  const days = countRentalDays(startDate, endDate);
  const totalRent = days * item.dailyRate;
  const totalWithDeposit = totalRent + depositCalc.finalDeposit;
  const buyVsBorrowSavings = Math.max(0, item.retailPrice - totalRent);

  const breakEvenDays =
    item.dailyRate > 0 ? Math.floor(item.retailPrice / item.dailyRate) : 0;
  const sliderMaxDays = Math.min(365, Math.max(breakEvenDays + 30, 60));
  const effectiveAnnualDays = Math.min(
    sliderMaxDays,
    Math.max(1, annualDaysNeeded)
  );
  const annualBorrowCost = effectiveAnnualDays * item.dailyRate;
  const isBorrowCheaper = effectiveAnnualDays < breakEvenDays;
  const annualSavings = item.retailPrice - annualBorrowCost;
  const fillPercent = Math.min(
    100,
    Math.max(2, Math.round((effectiveAnnualDays / sliderMaxDays) * 100))
  );
  const breakEvenPercent = Math.min(
    100,
    Math.max(0, Math.round((breakEvenDays / sliderMaxDays) * 100))
  );

  const dateInvalid =
    Boolean(startDate && endDate) &&
    (startDate < todayISO || endDate < startDate);

  const liveConflicts =
    !dateInvalid && startDate && endDate
      ? findBookingConflicts(state.bookings, item.id, startDate, endDate)
      : [];

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const res = createBooking({
      itemId: item.id,
      startDate,
      endDate,
      purposeNote,
      department:
        activeUser.accountType === "company" ? department : undefined,
    });

    if (!res.ok) {
      setSubmitError(res.error ?? "Could not submit booking request.");
      return;
    }

    if (res.data) {
      setSubmittedBookingId(res.data.id);
      setPurposeNote("");
    }
  };

  const applyConflictTestRange = (s: string, e: string) => {
    setCustomDates({ start: s, end: e });
    setSubmitError(null);
    setSubmittedBookingId(null);
    pushToast({
      type: "info",
      title: "Overlap test dates applied",
      description: `Selected ${formatDateRange(s, e)} to verify conflict blocking.`,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Hardware Catalog
        </Link>
        <span className="font-mono text-xs text-slate-400">
          ID: {item.id}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Hardware Specs, Accessories & Booked Dates */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <CategoryBadge category={item.category} />
              <ConditionBadge condition={item.condition} />
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">
                <MapPin className="h-3 w-3 text-slate-400" />
                {item.location}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-800">
                Retail MSRP: {formatINR(item.retailPrice)}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {item.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {item.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {item.useCaseTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-indigo-200 bg-indigo-50/70 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Key Technical Specs */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Hardware Specifications
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {item.specs.map((spec) => (
                  <div
                    key={spec}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                    <span>{spec}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Included Accessories */}
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Included in Kit (Verified at Pickup)
              </h2>
              <ul className="space-y-2">
                {item.includedAccessories.map((acc) => (
                  <li
                    key={acc}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <PackageCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{acc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Booked Dates Schedule & Conflict Transparency */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Calendar className="h-4.5 w-4.5 text-indigo-600" />
                  Booked Dates & Conflict Schedule
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Inclusive date windows with{" "}
                  <strong className="text-slate-700">Approved</strong> or{" "}
                  <strong className="text-slate-700">Active</strong> status are
                  locked against double-booking.
                </p>
              </div>
            </div>

            {lockingBookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-4 text-xs text-emerald-800">
                No locked reservations currently — all upcoming dates starting{" "}
                <strong className="font-mono">
                  {formatShortDate(todayISO)}
                </strong>{" "}
                are open!
              </div>
            ) : (
              <div className="space-y-2.5">
                {lockingBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-900">
                          {formatDateRange(booking.startDate, booking.endDate)}
                        </span>
                        <BookingStatusBadge status={booking.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        Reserved by{" "}
                        <span className="font-medium text-slate-700">
                          {booking.borrowerName}
                        </span>{" "}
                        • {booking.days} day{booking.days > 1 ? "s" : ""}
                      </p>
                    </div>

                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() =>
                          applyConflictTestRange(
                            booking.startDate,
                            booking.endDate
                          )
                        }
                        className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        Test Overlap Check
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {pendingBookings.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <Clock className="h-3.5 w-3.5" />
                  Pending Requests (Not Yet Locked)
                </p>
                <div className="space-y-2">
                  {pendingBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-lg border border-amber-200/70 bg-amber-50/60 px-3 py-2 text-xs"
                    >
                      <span className="font-mono font-medium text-amber-900">
                        {formatDateRange(b.startDate, b.endDate)}
                      </span>
                      <span className="text-amber-800">
                        Requested by {b.borrowerName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: INR Pricing, Trust Deposit, Booking Form & Break-Even Calculator */}
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            {/* Rate & Deposit Header */}
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                  {formatINR(item.dailyRate)}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {" "}
                  / day
                </span>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                  <Lock className="h-3 w-3" />
                  {formatINR(depositCalc.finalDeposit)} deposit
                </span>
                {depositCalc.tierKind === "discount" ? (
                  <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                    Base:{" "}
                    <span className="line-through">
                      {formatINR(depositCalc.baseDeposit)}
                    </span>{" "}
                    (-30%)
                  </p>
                ) : (
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Escrow-protected
                  </p>
                )}
              </div>
            </div>

            {/* Owner Trust Card with Reasoning */}
            <div className="my-4 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Hardware Owner
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.ownerName}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                  <Star className="h-3 w-3 fill-emerald-700 text-emerald-700" />
                  {ownerTrust.toFixed(ownerTrust % 1 === 0 ? 1 : 2)}/5
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                {formatTrustReasoning(ownerTrust, ownerReturns, ownerDisputes)}
              </p>
            </div>

            {isOwner ? (
              <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-900">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    <p className="font-semibold">You own this listing</p>
                    <p className="mt-1 leading-relaxed text-indigo-800">
                      To test borrowing, trust-discounted deposits, and date
                      conflict validation, switch to{" "}
                      <strong>Arjun (Borrower)</strong> in the top navbar, or
                      manage incoming requests in your Lending dashboard.
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Manage in Lending Dashboard
                </Link>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label
                      htmlFor="startDate"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Pickup Date
                    </label>
                    <input
                      id="startDate"
                      type="date"
                      min={todayISO}
                      value={startDate}
                      onChange={(e) => {
                        setCustomDates({ start: e.target.value, end: endDate });
                        setSubmitError(null);
                        setSubmittedBookingId(null);
                      }}
                      required
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="endDate"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Return Date
                    </label>
                    <input
                      id="endDate"
                      type="date"
                      min={startDate || todayISO}
                      value={endDate}
                      onChange={(e) => {
                        setCustomDates({ start: startDate, end: e.target.value });
                        setSubmitError(null);
                        setSubmittedBookingId(null);
                      }}
                      required
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                {activeUser.accountType === "company" && (
                  <div>
                    <label
                      htmlFor="departmentSelect"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Department / Cost Center
                    </label>
                    <select
                      id="departmentSelect"
                      value={department}
                      onChange={(e) =>
                        setDepartment(e.target.value as DepartmentTag)
                      }
                      className="w-full rounded-lg border border-indigo-200 bg-indigo-50/50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept} Team
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="purposeNote"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Project / Purpose{" "}
                    <span className="font-normal text-slate-400">
                      (optional)
                    </span>
                  </label>
                  <input
                    id="purposeNote"
                    type="text"
                    value={purposeNote}
                    onChange={(e) => setPurposeNote(e.target.value)}
                    placeholder="e.g., Fine-tuning LoRA for demo"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* Inline Date Validation & Conflict Alert */}
                {dateInvalid && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <p className="font-semibold">Invalid date range</p>
                      <p className="mt-0.5">
                        Return date must be on or after pickup date, starting{" "}
                        {formatShortDate(todayISO)} or later.
                      </p>
                    </div>
                  </div>
                )}

                {liveConflicts.length > 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <p className="font-bold">
                        Booking blocked — Date overlap detected
                      </p>
                      <p className="mt-1 leading-relaxed text-rose-800">
                        Your selection overlaps with existing reservation
                        {liveConflicts.length > 1 ? "s" : ""}:
                      </p>
                      <ul className="mt-1.5 space-y-1 font-mono text-[11px] font-semibold text-rose-900">
                        {liveConflicts.map((c) => (
                          <li key={c.id}>
                            • {formatDateRange(c.startDate, c.endDate)} (
                            {c.status})
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {submitError && liveConflicts.length === 0 && !dateInvalid && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Trust-Linked Deposit & Cost Breakdown */}
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      Rent ({formatINR(item.dailyRate)}/day × {days || 0} day
                      {days === 1 ? "" : "s"})
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatINR(totalRent)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span>Base Deposit</span>
                    <span
                      className={`font-mono tabular-nums ${
                        depositCalc.tierKind === "discount"
                          ? "text-slate-400 line-through"
                          : "font-semibold text-slate-900"
                      }`}
                    >
                      {formatINR(depositCalc.baseDeposit)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium">
                      Trust-Adjusted Deposit
                    </span>
                    <span className="font-mono font-bold tabular-nums text-slate-900">
                      {formatINR(depositCalc.finalDeposit)}
                    </span>
                  </div>

                  {/* Trust Tier Badge */}
                  <div
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                      depositCalc.tierKind === "discount"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : depositCalc.tierKind === "surcharge"
                        ? "border-rose-200 bg-rose-50 text-rose-800"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      {depositCalc.tierBadgeText}
                    </span>
                    <span className="font-mono">
                      {activeUser.trustScore.toFixed(
                        activeUser.trustScore % 1 === 0 ? 1 : 2
                      )}
                      /5
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                    <span>Total Escrow Commitment</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(
                        days > 0 ? totalWithDeposit : depositCalc.finalDeposit
                      )}
                    </span>
                  </div>
                </div>

                {/* Buy vs. Borrow Savings Box */}
                {days > 0 && (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-emerald-900">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                      Buy vs. Borrow Savings
                    </span>
                    <span className="font-mono font-bold">
                      Save {formatINR(buyVsBorrowSavings)}
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    dateInvalid || liveConflicts.length > 0 || days <= 0
                  }
                  className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
                >
                  Request Booking as {activeUser.shortName}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    Escrow only locks once {item.ownerName} approves
                  </span>
                </p>
              </form>
            )}

            {submittedBookingId && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                <p className="font-semibold">
                  Request sent! Stage 1: Pending Approval
                </p>
                <p className="mt-1 text-emerald-800">
                  Switch to <strong>{item.ownerName.split(" ")[0]}</strong> or
                  head to Dashboard to approve and unlock 6-digit handover
                  codes.
                </p>
                <Link
                  href="/dashboard"
                  className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
                >
                  Go to Handover Dashboard
                </Link>
              </div>
            )}
          </div>

          {/* Borrow vs. Buy Break-Even Calculator */}
          <section
            aria-label="Borrow vs. Buy Break-Even Calculator"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Calculator className="h-4 w-4 text-indigo-600" />
                Borrow vs. Buy Break-Even Calculator
              </h2>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                Break-even: Day {breakEvenDays}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label
                    htmlFor="annualDaysSlider"
                    className="font-semibold text-slate-700"
                  >
                    Days needed per year (N)
                  </label>
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono font-bold tabular-nums text-indigo-700">
                    {effectiveAnnualDays}{" "}
                    {effectiveAnnualDays === 1 ? "day" : "days"}
                  </span>
                </div>
                <input
                  id="annualDaysSlider"
                  type="range"
                  min={1}
                  max={sliderMaxDays}
                  value={effectiveAnnualDays}
                  onChange={(e) =>
                    setAnnualDaysNeeded(Number(e.target.value))
                  }
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Annual Borrow Cost
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-900">
                    {formatINR(annualBorrowCost)}
                  </p>
                </div>
                <div className="border-l border-slate-200 pl-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Retail Buy Price
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-900">
                    {formatINR(item.retailPrice)}
                  </p>
                </div>
              </div>

              {/* Thin visual progress bar relative to break-even day */}
              <div>
                <div className="relative h-2 w-full rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isBorrowCheaper ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                    style={{ width: `${fillPercent}%` }}
                  />
                  {breakEvenDays > 0 && breakEvenDays <= sliderMaxDays && (
                    <span
                      title={`Break-even threshold: Day ${breakEvenDays}`}
                      className="absolute -top-0.5 h-3 w-0.5 bg-slate-800"
                      style={{ left: `${breakEvenPercent}%` }}
                    />
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-slate-500">
                  <span>1d</span>
                  <span>Break-even: Day {breakEvenDays}</span>
                  <span>{sliderMaxDays}d</span>
                </div>
              </div>

              {/* Verdict Line */}
              <div
                className={`rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${
                  isBorrowCheaper
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                {isBorrowCheaper ? (
                  <p>
                    Borrowing is cheaper until{" "}
                    <strong>Day {breakEvenDays}</strong> — you save{" "}
                    <strong className="font-mono">
                      {formatINR(annualSavings)}
                    </strong>{" "}
                    this year.
                  </p>
                ) : (
                  <p>
                    At <strong>{effectiveAnnualDays} days/year</strong>, buying
                    new becomes cheaper (break-even is{" "}
                    <strong>Day {breakEvenDays}</strong>).
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
