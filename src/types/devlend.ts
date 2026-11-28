export type ItemCategory =
  | "GPUs & Compute"
  | "IoT & Robotics"
  | "VR/AR"
  | "QA Test Devices"
  | "Creator Gear";

export type UseCaseTag = "ML/AI" | "Hackathon" | "QA Testing" | "Content";

export type ItemCondition = "Mint" | "Good";

export type BookingStatus =
  | "Pending"
  | "Approved"
  | "Active"
  | "Returned"
  | "Declined";

export type DepositStatus =
  | "Pending Authorization"
  | "Held in Escrow"
  | "Released"
  | "Disputed"
  | "Voided";

export type ReturnCondition = "same_condition" | "damage_flagged";

export type DepartmentTag = "ML" | "QA" | "Design" | "Infra";

export type AccountType = "individual" | "company";

export type ActiveUserId = "arjun" | "priya" | "user-nimbus";

export interface UserProfile {
  id: string;
  name: string;
  shortName: string;
  roleLabel: "Borrower" | "Lender" | "Enterprise";
  accountType: AccountType;
  headline: string;
  trustScore: number;
  completedReturns: number;
  disputesCount: number;
  avatarInitials: string;
  location: string;
}

export interface ExistingBookingRange {
  id: string;
  borrowerName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  status: Extract<BookingStatus, "Approved" | "Active">;
}

export interface HardwareItem {
  id: string;
  title: string;
  category: ItemCategory;
  useCaseTags: UseCaseTag[];
  specs: string[];
  description: string;
  dailyRate: number;       // INR per day
  depositAmount: number;   // Base refundable deposit in INR
  retailPrice: number;     // Retail price in INR for Buy vs. Borrow savings
  ownerId: string;
  ownerName: string;
  ownerTrustScore: number;
  location: string;
  condition: ItemCondition;
  includedAccessories: string[];
  existingBookings: ExistingBookingRange[];
}

export interface PickupChecklist {
  accessoriesIncluded: boolean;
  noPhysicalDamage: boolean;
  hardwareBootsTested: boolean;
}

export interface ReturnChecklist {
  accessoriesReturned: boolean;
  wipedAndInspected: boolean;
  functionalCheckPassed: boolean;
}

export interface Booking {
  id: string;
  itemId: string;
  itemTitle: string;
  itemCategory: ItemCategory;
  ownerId: string;
  ownerName: string;
  borrowerId: string;
  borrowerName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  days: number;
  dailyRate: number;
  totalRent: number;
  baseDepositAmount: number;
  depositAmount: number;
  depositTierBadge?: string;
  status: BookingStatus;
  depositStatus: DepositStatus;
  pickupCode?: string;
  returnCode?: string;
  pickupChecklist?: PickupChecklist;
  returnChecklist?: ReturnChecklist;
  returnCondition?: ReturnCondition;
  damageNotes?: string;
  purposeNote?: string;
  department?: DepartmentTag;
  createdAt: string;
  approvedAt?: string;
  handedOverAt?: string;
  returnedAt?: string;
}

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  description?: string;
}

export interface DevLendState {
  activeUserId: ActiveUserId;
  users: Record<string, UserProfile>;
  items: HardwareItem[];
  bookings: Booking[];
}
