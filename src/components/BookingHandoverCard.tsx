"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Star,
  XCircle,
} from "lucide-react";
import {
  BookingStatusBadge,
  CategoryBadge,
  DepositStatusBadge,
} from "@/components/CategoryBadge";
import { useDevLend } from "@/context/DevLendContext";
import { findBookingConflicts, formatDateRange } from "@/lib/dates";
import { formatINR, formatTrustReasoning } from "@/lib/pricing";
import type {
  Booking,
  PickupChecklist,
  ReturnChecklist,
  ReturnCondition,
} from "@/types/devlend";

const STAGES: { key: Booking["status"]; label: string }[] = [
  { key: "Pending", label: "1. Pending" },
  { key: "Approved", label: "2. Approved" },
  { key: "Active", label: "3. In Use" },
  { key: "Returned", label: "4. Returned" },
];

function stageIndex(status: Booking["status"]): number {
  switch (status) {
    case "Pending":
      return 0;
    case "Approved":
      return 1;
    case "Active":
      return 2;
    case "Returned":
      return 3;
    default:
      return -1;
  }
}

export function BookingHandoverCard({
  booking,
  viewerRole,
}: {
  booking: Booking;
  viewerRole: "borrower" | "lender";
}) {
  const {
    state,
    approveBooking,
    declineBooking,
    verifyPickup,
    verifyReturn,
    pushToast,
  } = useDevLend();

  const [pickupChecklist, setPickupChecklist] = useState<PickupChecklist>({
    accessoriesIncluded: false,
    noPhysicalDamage: false,
    hardwareBootsTested: false,
  });
  const [pickupCodeInput, setPickupCodeInput] = useState("");
  const [pickupError, setPickupError] = useState<string | null>(null);

  const [returnChecklist, setReturnChecklist] = useState<ReturnChecklist>({
    accessoriesReturned: false,
    wipedAndInspected: false,
    functionalCheckPassed: false,
  });
  const [returnCondition, setReturnCondition] =
    useState<ReturnCondition>("same_condition");
  const [damageNotes, setDamageNotes] = useState("");
  const [returnCodeInput, setReturnCodeInput] = useState("");
  const [returnError, setReturnError] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const borrowerProfile = state.users[booking.borrowerId];
  const currentStage = stageIndex(booking.status);

  const pendingApprovalConflicts =
    viewerRole === "lender" && booking.status === "Pending"
      ? findBookingConflicts(
          state.bookings,
          booking.itemId,
          booking.startDate,
          booking.endDate,
          booking.id
        )
      : [];

  const copyCode = async (label: string, code: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedKey(label);
      pushToast({
        type: "info",
        title: `${label} copied (${code})`,
        description: "Switch roles in the navbar to verify handover.",
      });
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const handlePickupVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setPickupError(null);
    const res = verifyPickup(booking.id, pickupChecklist, pickupCodeInput);
    if (!res.ok) {
      setPickupError(res.error ?? "Pickup verification failed.");
    }
  };

  const handleReturnVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setReturnError(null);
    const res = verifyReturn(
      booking.id,
      returnChecklist,
      returnCondition,
      returnCodeInput,
      damageNotes
    );
    if (!res.ok) {
      setReturnError(res.error ?? "Return verification failed.");
    }
  };

  const allPickupChecked =
    pickupChecklist.accessoriesIncluded &&
    pickupChecklist.noPhysicalDamage &&
    pickupChecklist.hardwareBootsTested;

  const allReturnChecked =
    returnChecklist.accessoriesReturned &&
    returnChecklist.wipedAndInspected &&
    returnChecklist.functionalCheckPassed;

  return (
    <article className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:border-indigo-200 hover:shadow-md">
      <div>
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-2.5 border-b border-slate-100 pb-3.5 sm:flex-row sm:items-start">
          <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={booking.itemCategory} />
            <BookingStatusBadge status={booking.status} />
            <DepositStatusBadge
              status={booking.depositStatus}
              amount={booking.depositAmount}
            />
            {booking.depositTierBadge && (
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                {booking.depositTierBadge}
              </span>
            )}
            {booking.department && (
              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                Cost Center: {booking.department}
              </span>
            )}
          </div>

          <Link
            href={`/items/${booking.itemId}`}
            className="block text-base font-bold text-slate-900 transition-colors hover:text-indigo-600"
          >
            {booking.itemTitle}
          </Link>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-mono font-medium text-slate-800">
              <Calendar className="h-3.5 w-3.5 text-indigo-500" />
              {formatDateRange(booking.startDate, booking.endDate)} (
              {booking.days}d)
            </span>
            <span>
              Rent:{" "}
              <strong className="font-mono text-slate-900">
                {formatINR(booking.totalRent)}
              </strong>
            </span>
            {viewerRole === "lender" ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                Borrower:{" "}
                <strong className="text-slate-900">
                  {booking.borrowerName}
                </strong>
                {borrowerProfile && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                    <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" />
                    {formatTrustReasoning(
                      borrowerProfile.trustScore,
                      borrowerProfile.completedReturns,
                      borrowerProfile.disputesCount ?? 0
                    )}
                  </span>
                )}
              </span>
            ) : (
              <span>
                Lender:{" "}
                <strong className="text-slate-900">{booking.ownerName}</strong>
              </span>
            )}
          </div>

          {booking.purposeNote && (
            <p className="text-xs italic text-slate-500">
              &ldquo;{booking.purposeNote}&rdquo;
            </p>
          )}
        </div>

        <span className="shrink-0 font-mono text-[11px] text-slate-400">
          #{booking.id.slice(-8)}
        </span>
      </div>

      {/* 4-Stage Pipeline Stepper */}
      {booking.status !== "Declined" && (
        <div className="my-3.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {STAGES.map((stage, idx) => {
            const isComplete =
              currentStage > idx ||
              (booking.status === "Returned" && idx === 3);
            const isCurrent =
              currentStage === idx && booking.status !== "Returned";
            return (
              <div
                key={stage.key}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-medium ${
                  isComplete
                    ? "border-emerald-200 bg-emerald-50/80 text-emerald-800"
                    : isCurrent
                    ? "border-indigo-300 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500/20"
                    : "border-slate-200 bg-slate-50 text-slate-400"
                }`}
              >
                {isComplete ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      isCurrent ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  />
                )}
                <span className="truncate">{stage.label}</span>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Bottom Action & Verification Zone */}
      <div className="mt-1">
      {/* STAGE 1: PENDING */}
      {booking.status === "Pending" && viewerRole === "borrower" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <p className="font-semibold">
            Stage 1: Awaiting approval from {booking.ownerName}
          </p>
          <p className="mt-1 text-amber-800">
            Once {booking.ownerName.split(" ")[0]} approves, dates lock against
            double-booking, your {formatINR(booking.depositAmount)} deposit
            moves to <strong>Held in Escrow</strong>, and your 6-digit pickup
            code is generated.
          </p>
        </div>
      )}

      {booking.status === "Pending" && viewerRole === "lender" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Stage 1 Action: Review Request
              </p>
              {pendingApprovalConflicts.length > 0 ? (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Conflicts with an already locked booking (
                  {formatDateRange(
                    pendingApprovalConflicts[0].startDate,
                    pendingApprovalConflicts[0].endDate
                  )}
                  )
                </p>
              ) : (
                <p className="text-xs text-slate-600">
                  Approving locks dates, generates 6-digit pickup/return codes,
                  and holds <strong>{formatINR(booking.depositAmount)}</strong>{" "}
                  in escrow.
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => declineBooking(booking.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                Decline
              </button>
              <button
                type="button"
                disabled={pendingApprovalConflicts.length > 0}
                onClick={() => approveBooking(booking.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve & Lock Dates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: APPROVED (READY FOR PICKUP) */}
      {booking.status === "Approved" && viewerRole === "borrower" && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-800">
              <KeyRound className="h-3.5 w-3.5" />
              Stage 2: Ready for Pickup — Your Handover Code
            </p>
            <p className="mt-1 text-xs text-indigo-900">
              Present this 6-digit code to{" "}
              <strong>{booking.ownerName}</strong> after completing the hardware
              inspection at pickup.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-indigo-300 bg-white px-4 py-2 font-mono text-xl font-bold tracking-[0.25em] text-indigo-950 shadow-xs">
              {booking.pickupCode}
            </div>
            {booking.pickupCode && (
              <button
                type="button"
                onClick={() =>
                  copyCode("Pickup Code", booking.pickupCode ?? "")
                }
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-2.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                {copiedKey === "Pickup Code" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {booking.status === "Approved" && viewerRole === "lender" && (
        <form
          onSubmit={handlePickupVerify}
          className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4"
        >
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
              Stage 2 Handover: Pre-Pickup Condition Checklist & Code
              Verification
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 hover:border-indigo-300">
              <input
                type="checkbox"
                checked={pickupChecklist.accessoriesIncluded}
                onChange={(e) => {
                  setPickupChecklist((p) => ({
                    ...p,
                    accessoriesIncluded: e.target.checked,
                  }));
                  setPickupError(null);
                }}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Power adapter, cables & accessories included</span>
            </label>

            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 hover:border-indigo-300">
              <input
                type="checkbox"
                checked={pickupChecklist.noPhysicalDamage}
                onChange={(e) => {
                  setPickupChecklist((p) => ({
                    ...p,
                    noPhysicalDamage: e.target.checked,
                  }));
                  setPickupError(null);
                }}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>No physical damage, cracks, or bent pins</span>
            </label>

            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 hover:border-indigo-300">
              <input
                type="checkbox"
                checked={pickupChecklist.hardwareBootsTested}
                onChange={(e) => {
                  setPickupChecklist((p) => ({
                    ...p,
                    hardwareBootsTested: e.target.checked,
                  }));
                  setPickupError(null);
                }}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Hardware powers on, boots & tested clean</span>
            </label>
          </div>

          {pickupError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
              <span>{pickupError}</span>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex-1">
              <label htmlFor={`pickup-${booking.id}`} className="sr-only">
                Borrower 6-digit Pickup Code
              </label>
              <input
                id={`pickup-${booking.id}`}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pickupCodeInput}
                onChange={(e) => {
                  setPickupCodeInput(e.target.value.replace(/\D/g, ""));
                  setPickupError(null);
                }}
                placeholder={`Enter ${booking.borrowerName.split(" ")[0]}'s 6-digit Pickup Code`}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm tracking-widest text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <button
              type="submit"
              disabled={!allPickupChecked || pickupCodeInput.length !== 6}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
            >
              <ShieldCheck className="h-4 w-4" />
              Verify Pickup → Active
            </button>
          </div>
        </form>
      )}

      {/* STAGE 3: ACTIVE (IN USE) */}
      {booking.status === "Active" && viewerRole === "borrower" && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <KeyRound className="h-3.5 w-3.5" />
              Stage 3: Active (In Use) — Your Return Code
            </p>
            <p className="mt-1 text-xs text-emerald-900">
              Hand this 6-digit Return Code to{" "}
              <strong>{booking.ownerName}</strong> at drop-off to release your{" "}
              <strong>{formatINR(booking.depositAmount)}</strong> escrow
              deposit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-emerald-300 bg-white px-4 py-2 font-mono text-xl font-bold tracking-[0.25em] text-emerald-950 shadow-xs">
              {booking.returnCode}
            </div>
            {booking.returnCode && (
              <button
                type="button"
                onClick={() =>
                  copyCode("Return Code", booking.returnCode ?? "")
                }
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
              >
                {copiedKey === "Return Code" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {booking.status === "Active" && viewerRole === "lender" && (
        <form
          onSubmit={handleReturnVerify}
          className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4"
        >
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-emerald-700" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
              Stage 3 Return: Post-Return Condition Checklist & Escrow Release
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 hover:border-emerald-300">
              <input
                type="checkbox"
                checked={returnChecklist.accessoriesReturned}
                onChange={(e) => {
                  setReturnChecklist((p) => ({
                    ...p,
                    accessoriesReturned: e.target.checked,
                  }));
                  setReturnError(null);
                }}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>All cables, chargers & accessories returned</span>
            </label>

            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 hover:border-emerald-300">
              <input
                type="checkbox"
                checked={returnChecklist.wipedAndInspected}
                onChange={(e) => {
                  setReturnChecklist((p) => ({
                    ...p,
                    wipedAndInspected: e.target.checked,
                  }));
                  setReturnError(null);
                }}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Storage wiped / ports & chassis inspected</span>
            </label>

            <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 hover:border-emerald-300">
              <input
                type="checkbox"
                checked={returnChecklist.functionalCheckPassed}
                onChange={(e) => {
                  setReturnChecklist((p) => ({
                    ...p,
                    functionalCheckPassed: e.target.checked,
                  }));
                  setReturnError(null);
                }}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Functional boot & performance check passed</span>
            </label>
          </div>

          {/* Condition Verdict */}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setReturnCondition("same_condition")}
              className={`flex-1 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                returnCondition === "same_condition"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/30"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Returned in same condition (Release{" "}
                {formatINR(booking.depositAmount)} Escrow)
              </span>
            </button>

            <button
              type="button"
              onClick={() => setReturnCondition("damage_flagged")}
              className={`flex-1 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                returnCondition === "damage_flagged"
                  ? "border-rose-500 bg-rose-50 text-rose-900 ring-1 ring-rose-500/30"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                Flag damage / missing parts (Mark Disputed)
              </span>
            </button>
          </div>

          {returnCondition === "damage_flagged" && (
            <input
              type="text"
              value={damageNotes}
              onChange={(e) => setDamageNotes(e.target.value)}
              placeholder="Describe damage or missing item (e.g., Missing Thunderbolt cable)"
              className="w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          )}

          {returnError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
              <span>{returnError}</span>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex-1">
              <label htmlFor={`return-${booking.id}`} className="sr-only">
                Borrower 6-digit Return Code
              </label>
              <input
                id={`return-${booking.id}`}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={returnCodeInput}
                onChange={(e) => {
                  setReturnCodeInput(e.target.value.replace(/\D/g, ""));
                  setReturnError(null);
                }}
                placeholder={`Enter ${booking.borrowerName.split(" ")[0]}'s 6-digit Return Code`}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm tracking-widest text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={!allReturnChecked || returnCodeInput.length !== 6}
              className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 ${
                returnCondition === "damage_flagged"
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {returnCondition === "damage_flagged"
                ? "Verify Return & Dispute Escrow"
                : "Verify Return & Release Escrow"}
            </button>
          </div>
        </form>
      )}

      {/* STAGE 4: RETURNED */}
      {booking.status === "Returned" && (
        <div
          className={`rounded-xl border p-4 text-xs ${
            booking.depositStatus === "Disputed"
              ? "border-rose-200 bg-rose-50/70 text-rose-900"
              : "border-emerald-200 bg-emerald-50/60 text-emerald-900"
          }`}
        >
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="font-bold">
                Stage 4 Complete •{" "}
                {booking.depositStatus === "Disputed"
                  ? `Escrow Marked Disputed (${formatINR(booking.depositAmount)})`
                  : `Escrow Released (${formatINR(booking.depositAmount)} refunded)`}
              </p>
              {booking.damageNotes && (
                <p className="mt-1 text-rose-800">
                  Flagged Note: {booking.damageNotes}
                </p>
              )}
            </div>
            {borrowerProfile && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/60 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-800 shadow-2xs">
                <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                {borrowerProfile.shortName}:{" "}
                {formatTrustReasoning(
                  borrowerProfile.trustScore,
                  borrowerProfile.completedReturns,
                  borrowerProfile.disputesCount ?? 0
                )}
              </span>
            )}
          </div>
        </div>
      )}

      {/* DECLINED */}
      {booking.status === "Declined" && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
          Request declined by {booking.ownerName}. Dates were not locked and
          escrow authorization was voided.
        </div>
      )}
      </div>
    </article>
  );
}
