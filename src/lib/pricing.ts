export interface TrustDepositResult {
  baseDeposit: number;
  finalDeposit: number;
  adjustmentRate: number;
  tierLabel: string;
  tierBadgeText: string;
  tierKind: "discount" | "standard" | "surcharge";
}

/**
 * Formats an integer/numeric amount in Indian Rupees using en-IN grouping (e.g. ₹15,000).
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString("en-IN")}`;
}

/**
 * Calculates trust-linked refundable deposit:
 * - Trust >= 4.8: 30% discount
 * - Trust 4.0–4.79: Standard base deposit
 * - Trust < 4.0: +20% surcharge
 */
export function calculateTrustDeposit(
  baseDeposit: number,
  trustScore: number
): TrustDepositResult {
  if (trustScore >= 4.8) {
    return {
      baseDeposit,
      finalDeposit: Math.round(baseDeposit * 0.7),
      adjustmentRate: -0.3,
      tierLabel: "Trusted Tier (≥ 4.8)",
      tierBadgeText: "Trusted Borrower: 30% lower deposit",
      tierKind: "discount",
    };
  }

  if (trustScore >= 4.0) {
    return {
      baseDeposit,
      finalDeposit: Math.round(baseDeposit),
      adjustmentRate: 0,
      tierLabel: "Standard Tier (4.0–4.7)",
      tierBadgeText: "Standard refundable deposit",
      tierKind: "standard",
    };
  }

  return {
    baseDeposit,
    finalDeposit: Math.round(baseDeposit * 1.2),
    adjustmentRate: 0.2,
    tierLabel: "Starter Tier (< 4.0)",
    tierBadgeText: "Risk-adjusted: +20% refundable deposit",
    tierKind: "surcharge",
  };
}

/**
 * Formats concise user trust score reasoning (e.g. "4.9/5 • 12 on-time returns • 0 disputes").
 */
export function formatTrustReasoning(
  trustScore: number,
  completedReturns: number,
  disputesCount: number
): string {
  const scoreStr = trustScore.toFixed(trustScore % 1 === 0 ? 1 : 2).replace(/\.00$/, ".0");
  return `${scoreStr}/5 • ${completedReturns} on-time return${completedReturns === 1 ? "" : "s"} • ${disputesCount} dispute${disputesCount === 1 ? "" : "s"}`;
}
