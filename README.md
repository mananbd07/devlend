# DevLend — Community Tech-Hardware & Compute Lending

- **Live App:** https://devlend-lovat.vercel.app
- **GitHub Repo:** https://github.com/mananbd07/devlend

**DevLend** is a peer-to-peer tech-hardware and compute lending platform tailored for India's builder and startup hubs, built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**. Designed around reliability, conflict-free scheduling, and trust-linked escrow verification, it lets engineers rent GPUs, XR headsets, robotics kits, QA device packs, and creator gear with zero backend setup.

## Features

- **Indian Localization & INR (₹) Pricing**: All daily rates, deposits, Buy-vs-Borrow retail comparisons, and lender earnings use `en-IN` INR formatting (`₹1,500/day`, `₹15,000`) across Indian tech hubs (*Bengaluru – HSR Hub*, *Hyderabad – HITEC City*, *Pune – Baner*, *Gurugram – CyberHub*, *Jaipur – Malviya Nagar Tech Hub*).
- **Instant Demo Role Switcher (`Navbar`)**: Toggle between **Arjun Mehta (Borrower)** (`4.9/5 • 12 on-time returns • 0 disputes`) and **Priya Nair (Lender)** (`5.0/5 • 19 on-time returns • 0 disputes`) with live trust reasoning visible across the navbar and dashboard.
- **12 Pre-Seeded Tech Listings (`/` & `src/data/seed.ts`)**: Covers **GPUs & Compute**, **IoT & Robotics**, **VR/AR**, **QA Test Devices**, and **Creator Gear** (RTX 4090 eGPU, Apple Vision Pro Dev Kit, Mac Studio M2 Ultra, Raspberry Pi 5 Sensor Lab, iOS & Android QA Pack, Shure SM7B Kit, DJI Mini 4 Pro, Meta Quest 3, NVIDIA Jetson Orin Nano, Sony A7 IV Kit, Saleae Logic Pro 16 Kit, Portable 5G Dev Router) with retail prices (`retailPrice`) and completed history.
- **Home Page Impact Strip**: Displays **Hardware Shared**, **Estimated Savings vs. Buying New (₹)**, and **Verified Handovers Completed**, computed dynamically from the store.
- **Trust-Linked Dynamic Deposit Engine (`/items/[id]` & `src/lib/pricing.ts`)**:
  - `Trust >= 4.8`: **30% lower deposit** (*Trusted Borrower: 30% lower deposit*).
  - `Trust 4.0–4.7`: Standard base deposit.
  - `Trust < 4.0`: `+20%` risk-adjusted deposit.
- **Conflict-Free Booking Engine (`/items/[id]`)**: Inclusive date range math blocking overlapping `Approved` or `Active` reservations with exact conflicting date alerts, plus Buy-vs-Borrow savings preview.
- **List Hardware (`/list`)**: Add tech gear in INR with Indian hub shortcuts and live card preview.
- **4-Stage Verified Handover & Lender Earnings (`/dashboard`)**:
  1. **`Pending`**: Lender approves (locks dates, generates 6-digit `pickupCode` & `returnCode`, sets escrow `Held in Escrow`) or declines.
  2. **`Approved`**: Borrower sees 6-digit `pickupCode`; Lender completes Pre-Pickup Condition Checklist and verifies code to move to `Active`.
  3. **`Active`**: Borrower sees 6-digit `returnCode`; Lender completes Post-Return Condition Checklist, chooses same condition or flags damage, and verifies code.
  4. **`Returned`**: Escrow transitions to `Released` or `Disputed`, updating the Borrower's Trust Score, return count, and dispute count automatically. The **My Lending** tab includes a **Lender Earnings Card** (*Earned This Month* and *Active / Completed Lends*).

## Architecture Notes

- `src/types/devlend.ts` — Domain types including `retailPrice`, `disputesCount`, `baseDepositAmount`, and `depositTierBadge`.
- `src/lib/pricing.ts` — `formatINR`, `calculateTrustDeposit`, and `formatTrustReasoning`.
- `src/lib/dates.ts` — Timezone-safe `YYYY-MM-DD` date arithmetic and conflict detection.
- `src/data/seed.ts` — 12 tech-hardware items, Indian hub profiles, and completed/active/pending seed bookings.
- `src/context/DevLendContext.tsx` — Hydration-safe `useSyncExternalStore` store backed by `localStorage` (`devlend_workspace_v2`).
- `src/components/` — Modular client components (`Navbar`, `CatalogClient`, `ItemDetailClient`, `ListHardwareClient`, `DashboardClient`, `BookingHandoverCard`, `CategoryBadge`, `ToastContainer`).

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Run development server
npm run dev

# 3. Verify TypeScript, lint, and production build
npx tsc --noEmit
npm run lint
npm run build
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Use **Reset Demo Data** in the navbar or footer to restore the seeded 12-item state anytime.
