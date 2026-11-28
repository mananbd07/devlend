import type { Booking } from "@/types/devlend";

const MS_PER_DAY = 86_400_000;

/**
 * Formats a Date object into local YYYY-MM-DD without UTC offset drift.
 */
export function toLocalISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return toLocalISODate(new Date());
}

/**
 * Parses a YYYY-MM-DD string into a UTC day index for deterministic date arithmetic.
 */
export function parseISODateToDayIndex(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

export function addDaysISO(iso: string, offsetDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/**
 * Calculates inclusive rental days between startDate and endDate (minimum 1 when valid).
 */
export function countRentalDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0;
  const diff = parseISODateToDayIndex(endDate) - parseISODateToDayIndex(startDate);
  if (Number.isNaN(diff) || diff < 0) return 0;
  return diff + 1;
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatShortDate(iso: string): string {
  if (!iso || !iso.includes("-")) return iso;
  const [y, m, d] = iso.split("-").map(Number);
  const monthLabel = MONTH_NAMES[(m ?? 1) - 1] ?? "";
  return `${monthLabel} ${d}, ${y}`;
}

export function formatDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) return formatShortDate(startDate);
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  const sMon = MONTH_NAMES[(sm ?? 1) - 1] ?? "";
  const eMon = MONTH_NAMES[(em ?? 1) - 1] ?? "";
  if (sy === ey && sm === em) {
    return `${sMon} ${sd}–${ed}, ${sy}`;
  }
  if (sy === ey) {
    return `${sMon} ${sd} – ${eMon} ${ed}, ${sy}`;
  }
  return `${sMon} ${sd}, ${sy} – ${eMon} ${ed}, ${ey}`;
}

/**
 * Checks whether two inclusive [start, end] YYYY-MM-DD ranges overlap.
 */
export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA <= endB && endA >= startB;
}

/**
 * Returns all Approved or Active bookings for an item that overlap [startDate, endDate].
 */
export function findBookingConflicts(
  bookings: Booking[],
  itemId: string,
  startDate: string,
  endDate: string,
  excludeBookingId?: string
): Booking[] {
  if (!startDate || !endDate || startDate > endDate) return [];
  return bookings.filter(
    (b) =>
      b.itemId === itemId &&
      b.id !== excludeBookingId &&
      (b.status === "Approved" || b.status === "Active") &&
      rangesOverlap(startDate, endDate, b.startDate, b.endDate)
  );
}

/**
 * Returns true if any Approved or Active booking covers the given dateISO.
 */
export function isItemBookedOnDate(
  bookings: Booking[],
  itemId: string,
  dateISO: string
): boolean {
  return bookings.some(
    (b) =>
      b.itemId === itemId &&
      (b.status === "Approved" || b.status === "Active") &&
      b.startDate <= dateISO &&
      b.endDate >= dateISO
  );
}
