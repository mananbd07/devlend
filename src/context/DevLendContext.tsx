"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { createSeedState, DEFAULT_ANCHOR_DATE } from "@/data/seed";
import {
  countRentalDays,
  findBookingConflicts,
  formatDateRange,
  getTodayISO,
} from "@/lib/dates";
import {
  calculateTrustDeposit,
  formatINR,
  formatTrustReasoning,
} from "@/lib/pricing";
import type {
  ActiveUserId,
  Booking,
  DepartmentTag,
  DepositStatus,
  DevLendState,
  ExistingBookingRange,
  HardwareItem,
  ItemCategory,
  ItemCondition,
  PickupChecklist,
  ReturnChecklist,
  ReturnCondition,
  ToastItem,
  UseCaseTag,
  UserProfile,
} from "@/types/devlend";

const STORAGE_KEY = "devlend_workspace_v3";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface CreateBookingInput {
  itemId: string;
  startDate: string;
  endDate: string;
  purposeNote?: string;
  department?: DepartmentTag;
}

export interface CreateItemInput {
  title: string;
  category: ItemCategory;
  useCaseTags: UseCaseTag[];
  specs: string[];
  description: string;
  dailyRate: number;
  depositAmount: number;
  retailPrice?: number;
  location: string;
  condition: ItemCondition;
  includedAccessories: string[];
}

interface DevLendContextValue {
  state: DevLendState;
  activeUser: UserProfile;
  isHydrated: boolean;
  todayISO: string;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  switchRole: (userId: ActiveUserId) => void;
  createBooking: (input: CreateBookingInput) => ActionResult<Booking>;
  approveBooking: (bookingId: string) => ActionResult<Booking>;
  declineBooking: (bookingId: string) => ActionResult;
  verifyPickup: (
    bookingId: string,
    checklist: PickupChecklist,
    enteredCode: string
  ) => ActionResult;
  verifyReturn: (
    bookingId: string,
    checklist: ReturnChecklist,
    condition: ReturnCondition,
    enteredCode: string,
    damageNotes?: string
  ) => ActionResult;
  addItem: (input: CreateItemInput) => ActionResult<HardwareItem>;
  resetDemoData: () => void;
}

const DevLendContext = createContext<DevLendContextValue | null>(null);

function syncItemBookings(
  items: HardwareItem[],
  bookings: Booking[]
): HardwareItem[] {
  return items.map((item) => {
    const activeRanges: ExistingBookingRange[] = bookings
      .filter(
        (b) =>
          b.itemId === item.id &&
          (b.status === "Approved" || b.status === "Active")
      )
      .map((b) => ({
        id: b.id,
        borrowerName: b.borrowerName,
        startDate: b.startDate,
        endDate: b.endDate,
        status: b.status as "Approved" | "Active",
      }));

    return {
      ...item,
      existingBookings: activeRanges,
    };
  });
}

function generateSixDigitCode(exclude?: string): string {
  let code = "";
  do {
    code = String(Math.floor(100000 + Math.random() * 900000));
  } while (code === exclude);
  return code;
}

const SERVER_SNAPSHOT: DevLendState = createSeedState(DEFAULT_ANCHOR_DATE);
let cachedClientState: DevLendState | null = null;
const storeListeners = new Set<() => void>();

function readInitialClientState(): DevLendState {
  if (cachedClientState) return cachedClientState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DevLendState>;
      if (
        parsed &&
        Array.isArray(parsed.items) &&
        Array.isArray(parsed.bookings) &&
        parsed.users &&
        (parsed.activeUserId === "arjun" ||
          parsed.activeUserId === "priya" ||
          parsed.activeUserId === "user-nimbus")
      ) {
        cachedClientState = {
          activeUserId: parsed.activeUserId,
          users: parsed.users,
          items: syncItemBookings(parsed.items, parsed.bookings),
          bookings: parsed.bookings,
        };
        return cachedClientState;
      }
    }
  } catch {
    // Fall back to fresh seed if stored JSON is invalid
  }

  const fresh = createSeedState(getTodayISO());
  cachedClientState = fresh;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage quota errors
  }
  return fresh;
}

function subscribeStore(listener: () => void): () => void {
  storeListeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedClientState = null;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    storeListeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getClientSnapshot(): DevLendState {
  return readInitialClientState();
}

function getServerSnapshot(): DevLendState {
  return SERVER_SNAPSHOT;
}

function writeClientState(next: DevLendState): void {
  cachedClientState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  storeListeners.forEach((listener) => listener());
}

const noopSubscribe = () => () => {};

export function DevLendProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );

  const todayISO = useSyncExternalStore(
    noopSubscribe,
    () => getTodayISO(),
    () => DEFAULT_ANCHOR_DATE
  );

  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const activeUser = useMemo(() => {
    return state.users[state.activeUserId] ?? state.users.arjun;
  }, [state.activeUserId, state.users]);

  const switchRole = useCallback(
    (userId: ActiveUserId) => {
      if (state.activeUserId === userId) return;
      const targetUser = state.users[userId];
      writeClientState({
        ...state,
        activeUserId: userId,
      });
      pushToast({
        type: "info",
        title: `Active role: ${targetUser.shortName} (${targetUser.roleLabel})`,
        description: formatTrustReasoning(
          targetUser.trustScore,
          targetUser.completedReturns,
          targetUser.disputesCount ?? 0
        ),
      });
    },
    [state, pushToast]
  );

  const createBooking = useCallback(
    (input: CreateBookingInput): ActionResult<Booking> => {
      const item = state.items.find((i) => i.id === input.itemId);
      if (!item) {
        return { ok: false, error: "Hardware listing could not be found." };
      }

      const borrower = state.users[state.activeUserId];
      if (!borrower) {
        return { ok: false, error: "Active user profile not found." };
      }

      if (item.ownerId === borrower.id) {
        return {
          ok: false,
          error: "You cannot book your own hardware listing.",
        };
      }

      if (!input.startDate || !input.endDate) {
        return {
          ok: false,
          error: "Select both a pickup date and return date.",
        };
      }

      if (input.startDate < todayISO) {
        return {
          ok: false,
          error: `Pickup date cannot be earlier than today (${todayISO}).`,
        };
      }

      if (input.endDate < input.startDate) {
        return {
          ok: false,
          error: "Return date must be on or after the pickup date.",
        };
      }

      const conflicts = findBookingConflicts(
        state.bookings,
        item.id,
        input.startDate,
        input.endDate
      );

      if (conflicts.length > 0) {
        const conflictList = conflicts
          .map(
            (c) =>
              `${formatDateRange(c.startDate, c.endDate)} (${c.status})`
          )
          .join(", ");
        return {
          ok: false,
          error: `Date conflict detected with existing reservation: ${conflictList}. Choose non-overlapping dates.`,
        };
      }

      const days = countRentalDays(input.startDate, input.endDate);
      const totalRent = days * item.dailyRate;
      const depositCalc = calculateTrustDeposit(
        item.depositAmount,
        borrower.trustScore
      );

      const booking: Booking = {
        id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemId: item.id,
        itemTitle: item.title,
        itemCategory: item.category,
        ownerId: item.ownerId,
        ownerName: item.ownerName,
        borrowerId: borrower.id,
        borrowerName: borrower.name,
        startDate: input.startDate,
        endDate: input.endDate,
        days,
        dailyRate: item.dailyRate,
        totalRent,
        baseDepositAmount: depositCalc.baseDeposit,
        depositAmount: depositCalc.finalDeposit,
        depositTierBadge: depositCalc.tierBadgeText,
        status: "Pending",
        depositStatus: "Pending Authorization",
        purposeNote: input.purposeNote?.trim() || undefined,
        department:
          borrower.accountType === "company" ? input.department : undefined,
        createdAt: new Date().toISOString(),
      };

      const nextBookings = [booking, ...state.bookings];
      writeClientState({
        ...state,
        bookings: nextBookings,
        items: syncItemBookings(state.items, nextBookings),
      });

      pushToast({
        type: "success",
        title: "Booking request submitted",
        description: `${item.title} (${formatDateRange(input.startDate, input.endDate)}) • Deposit: ${formatINR(depositCalc.finalDeposit)}`,
      });

      return { ok: true, data: booking };
    },
    [state, todayISO, pushToast]
  );

  const approveBooking = useCallback(
    (bookingId: string): ActionResult<Booking> => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) {
        return { ok: false, error: "Booking not found." };
      }
      if (target.ownerId !== state.activeUserId) {
        return {
          ok: false,
          error: "Only the item owner can approve this request.",
        };
      }
      if (target.status !== "Pending") {
        return { ok: false, error: "Only Pending requests can be approved." };
      }

      const conflicts = findBookingConflicts(
        state.bookings,
        target.itemId,
        target.startDate,
        target.endDate,
        target.id
      );

      if (conflicts.length > 0) {
        const conflictSummary = conflicts
          .map((c) => formatDateRange(c.startDate, c.endDate))
          .join(", ");
        const err = `Cannot approve: dates overlap with an existing booking (${conflictSummary}).`;
        pushToast({
          type: "error",
          title: "Approval blocked by date conflict",
          description: err,
        });
        return { ok: false, error: err };
      }

      const pickupCode = generateSixDigitCode();
      const returnCode = generateSixDigitCode(pickupCode);

      const updatedBooking: Booking = {
        ...target,
        status: "Approved",
        depositStatus: "Held in Escrow",
        pickupCode,
        returnCode,
        approvedAt: new Date().toISOString(),
      };

      const nextBookings = state.bookings.map((b) =>
        b.id === bookingId ? updatedBooking : b
      );

      writeClientState({
        ...state,
        bookings: nextBookings,
        items: syncItemBookings(state.items, nextBookings),
      });

      pushToast({
        type: "success",
        title: "Booking approved & dates locked",
        description: `Escrow (${formatINR(target.depositAmount)}) held. Handover codes generated for ${target.borrowerName}.`,
      });

      return { ok: true, data: updatedBooking };
    },
    [state, pushToast]
  );

  const declineBooking = useCallback(
    (bookingId: string): ActionResult => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return { ok: false, error: "Booking not found." };
      if (target.ownerId !== state.activeUserId) {
        return {
          ok: false,
          error: "Only the item owner can decline this request.",
        };
      }
      if (target.status !== "Pending") {
        return { ok: false, error: "Only Pending requests can be declined." };
      }

      const nextBookings = state.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: "Declined" as const,
              depositStatus: "Voided" as DepositStatus,
            }
          : b
      );

      writeClientState({
        ...state,
        bookings: nextBookings,
        items: syncItemBookings(state.items, nextBookings),
      });

      pushToast({
        type: "info",
        title: "Request declined",
        description: `${target.itemTitle} dates remain open.`,
      });

      return { ok: true };
    },
    [state, pushToast]
  );

  const verifyPickup = useCallback(
    (
      bookingId: string,
      checklist: PickupChecklist,
      enteredCode: string
    ): ActionResult => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return { ok: false, error: "Booking not found." };
      if (target.ownerId !== state.activeUserId) {
        return { ok: false, error: "Only the lender can verify handover." };
      }
      if (target.status !== "Approved") {
        return {
          ok: false,
          error: "Booking must be Approved before pickup verification.",
        };
      }

      if (
        !checklist.accessoriesIncluded ||
        !checklist.noPhysicalDamage ||
        !checklist.hardwareBootsTested
      ) {
        return {
          ok: false,
          error: "Complete all 3 Pre-Pickup Condition Checklist items first.",
        };
      }

      const normalizedCode = enteredCode.trim();
      if (!/^\d{6}$/.test(normalizedCode)) {
        return {
          ok: false,
          error: "Enter a valid 6-digit numeric Pickup Code.",
        };
      }

      if (normalizedCode !== target.pickupCode) {
        return {
          ok: false,
          error: `Pickup code mismatch. Ask ${target.borrowerName} for the 6-digit code shown in their Borrowing tab.`,
        };
      }

      const nextBookings = state.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: "Active" as const,
              pickupChecklist: checklist,
              handedOverAt: new Date().toISOString(),
            }
          : b
      );

      writeClientState({
        ...state,
        bookings: nextBookings,
        items: syncItemBookings(state.items, nextBookings),
      });

      pushToast({
        type: "success",
        title: "Pickup verified — Rental now Active",
        description: `${target.itemTitle} handed over to ${target.borrowerName}.`,
      });

      return { ok: true };
    },
    [state, pushToast]
  );

  const verifyReturn = useCallback(
    (
      bookingId: string,
      checklist: ReturnChecklist,
      condition: ReturnCondition,
      enteredCode: string,
      damageNotes?: string
    ): ActionResult => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return { ok: false, error: "Booking not found." };
      if (target.ownerId !== state.activeUserId) {
        return { ok: false, error: "Only the lender can verify return." };
      }
      if (target.status !== "Active") {
        return {
          ok: false,
          error: "Booking must be Active before return verification.",
        };
      }

      if (
        !checklist.accessoriesReturned ||
        !checklist.wipedAndInspected ||
        !checklist.functionalCheckPassed
      ) {
        return {
          ok: false,
          error: "Complete all 3 Post-Return Condition Checklist items first.",
        };
      }

      const normalizedCode = enteredCode.trim();
      if (!/^\d{6}$/.test(normalizedCode)) {
        return {
          ok: false,
          error: "Enter a valid 6-digit numeric Return Code.",
        };
      }

      if (normalizedCode !== target.returnCode) {
        return {
          ok: false,
          error: `Return code mismatch. Ask ${target.borrowerName} for the 6-digit Return Code shown in their Borrowing tab.`,
        };
      }

      const isSameCondition = condition === "same_condition";
      const nextDepositStatus: DepositStatus = isSameCondition
        ? "Released"
        : "Disputed";

      const nextBookings = state.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: "Returned" as const,
              depositStatus: nextDepositStatus,
              returnChecklist: checklist,
              returnCondition: condition,
              damageNotes: !isSameCondition
                ? damageNotes?.trim() ||
                  "Damage or missing parts flagged on return."
                : undefined,
              returnedAt: new Date().toISOString(),
            }
          : b
      );

      const borrower = state.users[target.borrowerId];
      const nextUsers = { ...state.users };
      let trustDescription = "";

      if (borrower) {
        const currentDisputes = borrower.disputesCount ?? 0;
        if (isSameCondition) {
          const nextReturns = borrower.completedReturns + 1;
          const nextScore = Math.min(
            5.0,
            Number(
              (
                (borrower.trustScore * borrower.completedReturns + 5.0) /
                nextReturns
              ).toFixed(2)
            )
          );
          nextUsers[target.borrowerId] = {
            ...borrower,
            completedReturns: nextReturns,
            trustScore: nextScore,
            disputesCount: currentDisputes,
          };
          trustDescription = `${borrower.shortName}: ${formatTrustReasoning(nextScore, nextReturns, currentDisputes)}`;
        } else {
          const totalWeight = borrower.completedReturns + 1;
          const nextScore = Math.max(
            1.0,
            Number(
              (
                (borrower.trustScore * borrower.completedReturns + 2.5) /
                totalWeight
              ).toFixed(2)
            )
          );
          const nextDisputes = currentDisputes + 1;
          nextUsers[target.borrowerId] = {
            ...borrower,
            trustScore: nextScore,
            disputesCount: nextDisputes,
          };
          trustDescription = `Escrow disputed • ${borrower.shortName}: ${formatTrustReasoning(nextScore, borrower.completedReturns, nextDisputes)}`;
        }
      }

      writeClientState({
        ...state,
        users: nextUsers,
        bookings: nextBookings,
        items: syncItemBookings(state.items, nextBookings),
      });

      pushToast({
        type: isSameCondition ? "success" : "error",
        title: isSameCondition
          ? `Return verified • ${formatINR(target.depositAmount)} deposit released`
          : `Damage flagged • ${formatINR(target.depositAmount)} deposit marked Disputed`,
        description: trustDescription || undefined,
      });

      return { ok: true };
    },
    [state, pushToast]
  );

  const addItem = useCallback(
    (input: CreateItemInput): ActionResult<HardwareItem> => {
      const owner = state.users[state.activeUserId];
      if (!owner) {
        return { ok: false, error: "Active user profile not found." };
      }

      const cleanTitle = input.title.trim();
      if (cleanTitle.length < 4) {
        return { ok: false, error: "Title must be at least 4 characters." };
      }
      if (input.specs.length === 0) {
        return {
          ok: false,
          error: "Add at least one key hardware specification.",
        };
      }
      if (input.dailyRate <= 0) {
        return { ok: false, error: "Daily rate must be greater than ₹0." };
      }
      if (input.depositAmount < 0) {
        return { ok: false, error: "Deposit amount cannot be negative." };
      }

      const derivedRetail =
        input.retailPrice && input.retailPrice > 0
          ? Number(input.retailPrice)
          : Math.max(Number(input.dailyRate) * 90, Number(input.depositAmount) * 6);

      const newItem: HardwareItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        category: input.category,
        useCaseTags:
          input.useCaseTags.length > 0 ? input.useCaseTags : ["Hackathon"],
        specs: input.specs,
        description:
          input.description.trim() ||
          `${cleanTitle} maintained by ${owner.name} at ${input.location}.`,
        dailyRate: Number(input.dailyRate),
        depositAmount: Number(input.depositAmount),
        retailPrice: derivedRetail,
        ownerId: owner.id,
        ownerName: owner.name,
        ownerTrustScore: owner.trustScore,
        location: input.location.trim() || owner.location,
        condition: input.condition,
        includedAccessories:
          input.includedAccessories.length > 0
            ? input.includedAccessories
            : ["Power Adapter / Cable", "Protective Carrying Case"],
        existingBookings: [],
      };

      const nextItems = [newItem, ...state.items];
      writeClientState({
        ...state,
        items: nextItems,
      });

      pushToast({
        type: "success",
        title: "Hardware listed in catalog",
        description: `${newItem.title} (${formatINR(newItem.dailyRate)}/day) is now live.`,
      });

      return { ok: true, data: newItem };
    },
    [state, pushToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState(getTodayISO());
    writeClientState(fresh);
    pushToast({
      type: "info",
      title: "Demo data reset",
      description:
        "Restored 12 INR tech items, trust scores, and handover bookings.",
    });
  }, [pushToast]);

  const value: DevLendContextValue = useMemo(
    () => ({
      state,
      activeUser,
      isHydrated,
      todayISO,
      toasts,
      dismissToast,
      pushToast,
      switchRole,
      createBooking,
      approveBooking,
      declineBooking,
      verifyPickup,
      verifyReturn,
      addItem,
      resetDemoData,
    }),
    [
      state,
      activeUser,
      isHydrated,
      todayISO,
      toasts,
      dismissToast,
      pushToast,
      switchRole,
      createBooking,
      approveBooking,
      declineBooking,
      verifyPickup,
      verifyReturn,
      addItem,
      resetDemoData,
    ]
  );

  return (
    <DevLendContext.Provider value={value}>{children}</DevLendContext.Provider>
  );
}

export function useDevLend(): DevLendContextValue {
  const ctx = useContext(DevLendContext);
  if (!ctx) {
    throw new Error("useDevLend must be used inside a DevLendProvider");
  }
  return ctx;
}
