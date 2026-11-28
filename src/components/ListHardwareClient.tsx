"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import {
  CATEGORY_META,
  CategoryBadge,
  ConditionBadge,
} from "@/components/CategoryBadge";
import { useDevLend } from "@/context/DevLendContext";
import { formatINR } from "@/lib/pricing";
import type { ItemCategory, ItemCondition, UseCaseTag } from "@/types/devlend";

const CATEGORIES: ItemCategory[] = [
  "GPUs & Compute",
  "IoT & Robotics",
  "VR/AR",
  "QA Test Devices",
  "Creator Gear",
];

const USE_CASE_TAGS: UseCaseTag[] = [
  "ML/AI",
  "Hackathon",
  "QA Testing",
  "Content",
];

const INDIAN_HUBS = [
  "Bengaluru – HSR Hub",
  "Hyderabad – HITEC City",
  "Pune – Baner",
  "Gurugram – CyberHub",
  "Jaipur – Malviya Nagar Tech Hub",
];

export function ListHardwareClient() {
  const router = useRouter();
  const { activeUser, addItem } = useDevLend();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ItemCategory>("GPUs & Compute");
  const [condition, setCondition] = useState<ItemCondition>("Mint");
  const [location, setLocation] = useState(activeUser.location);
  const [dailyRate, setDailyRate] = useState("750");
  const [depositAmount, setDepositAmount] = useState("7500");
  const [retailPrice, setRetailPrice] = useState("54000");
  const [useCaseTags, setUseCaseTags] = useState<UseCaseTag[]>(["ML/AI"]);
  const [specInput, setSpecInput] = useState("");
  const [specs, setSpecs] = useState<string[]>([
    "USB-C / Thunderbolt 4 Ready",
    "Verified Bench Tested",
  ]);
  const [accessoriesText, setAccessoriesText] = useState(
    "Original Power Adapter, Protective Hard Case"
  );
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const toggleUseCase = (tag: UseCaseTag) => {
    setUseCaseTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddSpec = () => {
    const cleaned = specInput.trim();
    if (!cleaned) return;
    if (!specs.includes(cleaned)) {
      setSpecs((prev) => [...prev, cleaned]);
    }
    setSpecInput("");
  };

  const removeSpec = (target: string) => {
    setSpecs((prev) => prev.filter((s) => s !== target));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedRate = Number(dailyRate);
    const parsedDeposit = Number(depositAmount);
    const parsedRetail = Number(retailPrice);
    const finalSpecs = specInput.trim()
      ? [...specs, specInput.trim()]
      : specs;

    const includedAccessories = accessoriesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = addItem({
      title,
      category,
      useCaseTags,
      specs: finalSpecs,
      description,
      dailyRate: parsedRate,
      depositAmount: parsedDeposit,
      retailPrice: parsedRetail > 0 ? parsedRetail : undefined,
      location,
      condition,
      includedAccessories,
    });

    if (!res.ok) {
      setError(res.error ?? "Please check the hardware details.");
      return;
    }

    router.push(res.data ? `/items/${res.data.id}` : "/");
  };

  const { iconBgClass, Icon } = CATEGORY_META[category];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Catalog
        </Link>
        <span className="text-xs text-slate-500">
          Listing as{" "}
          <strong className="text-slate-900">{activeUser.name}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Form Column */}
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              List Community Hardware
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Share idle GPUs, robotics kits, or test devices across Indian tech
              hubs with escrow protection and 6-digit verified handovers.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="title"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Hardware Title *
              </label>
              <input
                id="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. NVIDIA Jetson AGX Orin 64GB Dev Kit"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="category"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Category *
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="condition"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Condition *
                </label>
                <select
                  id="condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ItemCondition)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="Mint">Mint (Like New)</option>
                  <option value="Good">Good (Normal Wear)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="dailyRate"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Daily Rate (₹ INR) *
                </label>
                <input
                  id="dailyRate"
                  type="number"
                  min={50}
                  step={50}
                  required
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="depositAmount"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Base Deposit (₹ INR) *
                </label>
                <input
                  id="depositAmount"
                  type="number"
                  min={0}
                  step={500}
                  required
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="retailPrice"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Retail Price (₹ INR)
                </label>
                <input
                  id="retailPrice"
                  type="number"
                  min={0}
                  step={1000}
                  value={retailPrice}
                  onChange={(e) => setRetailPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="location"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Pickup Tech Hub / City *
              </label>
              <input
                id="location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru – HSR Hub"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {INDIAN_HUBS.map((hub) => (
                  <button
                    key={hub}
                    type="button"
                    onClick={() => setLocation(hub)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
                      location === hub
                        ? "border-indigo-300 bg-indigo-50 font-semibold text-indigo-700"
                        : "border-slate-200 bg-white text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {hub}
                  </button>
                ))}
              </div>
            </div>

            {/* Use-Case Tags */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Use-Case Tags
              </span>
              <div className="flex flex-wrap gap-2">
                {USE_CASE_TAGS.map((tag) => {
                  const active = useCaseTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleUseCase(tag)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Key Specs Builder */}
            <div>
              <label
                htmlFor="specInput"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Key Technical Specifications *
              </label>
              <div className="flex gap-2">
                <input
                  id="specInput"
                  type="text"
                  value={specInput}
                  onChange={(e) => setSpecInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSpec();
                    }
                  }}
                  placeholder="Add spec (e.g. 64GB LPDDR5, 275 TOPS AI)"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={handleAddSpec}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
              {specs.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {specs.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700"
                    >
                      {s}
                      <button
                        type="button"
                        onClick={() => removeSpec(s)}
                        aria-label={`Remove ${s}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="accessories"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Included Accessories (comma-separated)
              </label>
              <input
                id="accessories"
                type="text"
                value={accessoriesText}
                onChange={(e) => setAccessoriesText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Notes for Borrowers
              </label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mention OS/driver setup, ideal workloads, or pickup instructions..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <Link
                href="/"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-600"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Publish to DevLend Catalog
              </button>
            </div>
          </form>
        </div>

        {/* Live Catalog Preview Column */}
        <div className="space-y-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Live Catalog Card Preview
            </p>

            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${iconBgClass}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <CategoryBadge category={category} />
                  <ConditionBadge condition={condition} />
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Available
              </span>
            </div>

            <h2 className="text-base font-bold text-slate-900">
              {title.trim() || "Your Hardware Title"}
            </h2>
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {location.trim() || "Bengaluru – HSR Hub"}
            </p>

            <ul className="mt-3 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3">
              {(specs.length > 0
                ? specs.slice(0, 4)
                : ["Add specs on the left"]
              ).map((s) => (
                <li
                  key={s}
                  className="flex items-center gap-2 font-mono text-[11px] text-slate-700"
                >
                  <span className="h-1 w-1 rounded-full bg-indigo-500" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex flex-wrap gap-1">
              {useCaseTags.map((t) => (
                <span
                  key={t}
                  className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600"
                >
                  {t}
                </span>
              ))}
            </div>

            <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
              <div>
                <span className="font-mono text-lg font-bold text-slate-900">
                  {formatINR(Number(dailyRate) || 0)}
                </span>
                <span className="text-xs text-slate-500">/day</span>
              </div>
              <span className="font-mono text-xs text-slate-600">
                {formatINR(Number(depositAmount) || 0)} base deposit
              </span>
            </div>

            {Number(retailPrice) > 0 && (
              <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-[11px] text-emerald-800">
                Retail MSRP: {formatINR(Number(retailPrice))}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
              <span>{activeUser.name}</span>
              <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-emerald-700">
                <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                {activeUser.trustScore.toFixed(
                  activeUser.trustScore % 1 === 0 ? 1 : 2
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
