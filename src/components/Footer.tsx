"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw, ShieldCheck } from "lucide-react";
import { useDevLend } from "@/context/DevLendContext";

export function Footer() {
  const { resetDemoData } = useDevLend();

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            DevLend
          </span>
          <span>•</span>
          <span>
            Community Tech-Hardware & Compute Lending with 4-Stage Verified Escrow
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="transition-colors hover:text-slate-900"
          >
            Catalog
          </Link>
          <Link
            href="/dashboard"
            className="transition-colors hover:text-slate-900"
          >
            Handover Dashboard
          </Link>
          <Link
            href="/list"
            className="transition-colors hover:text-slate-900"
          >
            List Gear
          </Link>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Demo Data
          </button>
        </div>
      </div>
    </footer>
  );
}
