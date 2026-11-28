import React from "react";
import {
  Camera,
  Cpu,
  Glasses,
  Radio,
  Smartphone,
} from "lucide-react";
import { formatINR } from "@/lib/pricing";
import type {
  BookingStatus,
  DepositStatus,
  ItemCategory,
  ItemCondition,
} from "@/types/devlend";

export const CATEGORY_META: Record<
  ItemCategory,
  {
    badgeClass: string;
    iconBgClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  "GPUs & Compute": {
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    iconBgClass: "bg-indigo-600/10 text-indigo-600 border-indigo-200",
    Icon: Cpu,
  },
  "IoT & Robotics": {
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    iconBgClass: "bg-emerald-600/10 text-emerald-600 border-emerald-200",
    Icon: Radio,
  },
  "VR/AR": {
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200/80",
    iconBgClass: "bg-violet-600/10 text-violet-600 border-violet-200",
    Icon: Glasses,
  },
  "QA Test Devices": {
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
    iconBgClass: "bg-sky-600/10 text-sky-600 border-sky-200",
    Icon: Smartphone,
  },
  "Creator Gear": {
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
    iconBgClass: "bg-amber-600/10 text-amber-600 border-amber-200",
    Icon: Camera,
  },
};

export function CategoryBadge({ category }: { category: ItemCategory }) {
  const meta = CATEGORY_META[category];
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {category}
    </span>
  );
}

export function ConditionBadge({ condition }: { condition: ItemCondition }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
        condition === "Mint"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-100 text-slate-700"
      }`}
    >
      {condition}
    </span>
  );
}

const BOOKING_STATUS_STYLES: Record<BookingStatus, string> = {
  Pending: "border-amber-200 bg-amber-50 text-amber-800",
  Approved: "border-indigo-200 bg-indigo-50 text-indigo-800",
  Active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Returned: "border-slate-200 bg-slate-100 text-slate-700",
  Declined: "border-rose-200 bg-rose-50 text-rose-700",
};

const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  Pending: "Pending Approval",
  Approved: "Approved • Ready for Pickup",
  Active: "Active • In Use",
  Returned: "Returned",
  Declined: "Declined",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${BOOKING_STATUS_STYLES[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "Active"
            ? "bg-emerald-500"
            : status === "Approved"
            ? "bg-indigo-500"
            : status === "Pending"
            ? "bg-amber-500"
            : status === "Declined"
            ? "bg-rose-500"
            : "bg-slate-400"
        }`}
      />
      {BOOKING_STATUS_LABELS[status]}
    </span>
  );
}

const DEPOSIT_STATUS_STYLES: Record<DepositStatus, string> = {
  "Pending Authorization": "border-slate-200 bg-slate-50 text-slate-600",
  "Held in Escrow": "border-amber-200 bg-amber-50 text-amber-800",
  Released: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Disputed: "border-rose-200 bg-rose-50 text-rose-700",
  Voided: "border-slate-200 bg-slate-100 text-slate-500",
};

export function DepositStatusBadge({
  status,
  amount,
}: {
  status: DepositStatus;
  amount: number;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs font-medium ${DEPOSIT_STATUS_STYLES[status]}`}
    >
      <span>{formatINR(amount)}</span>
      <span className="opacity-50">•</span>
      <span>{status}</span>
    </span>
  );
}
