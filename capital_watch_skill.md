# AI Agent Skill File: Build a SaaS Application (Capital Watch — Wholesale & Retail Watch POS, Inventory & Credit Ledger System)

## 1. Application Overview
Build a multi-tenant, real-time Watch Wholesale & Retail Management, Point-of-Sale (POS), Barcode, and Credit Ledger SaaS application modeled on **Capital Watch** (No. 164, 2nd Cross Street, Pettah, Colombo • Contact: 077 155 6949 • Owner: Rasheed), customizable for any watch or timepiece merchant. The platform features a unified, sunlit light-mode **Split-Screen Animated Login & SaaS Showcase** alongside a crisp white-background, role-based workspace supporting **Dual Wholesale & Retail Pricing**, flexible discounts for both tiers, **3 concurrent Cashier Counters**, an **Owner Mobile Command View**, full-bleed watch photography item cards, barcode scanning & watch-strap label printing, wholesale returns/credit notes, **Debtors (Island-Wide Dealers)** & **Creditors (Watch Suppliers)** ledgers, Daily/Weekly/Monthly financial analytics, granular per-user module/action permissions, and a **Button-Enabled Optional AI Module**.

## 2. Technology Stack
- Frontend Framework: Next.js 15 (App Router)
- Styling: Tailwind CSS (configured for mobile-first responsiveness, strictly light/white theme)
- Backend/API: Next.js Server Actions & API Route Handlers
- Database: Firebase Firestore & Firebase Realtime Database (RTDB)
- Authentication: Firebase Authentication (Email/Password + Google OAuth)
- Additional Tools: Zod (validation schemas), Lucide React (icons), Toggleable AI Insights Service (feature-flagged)

## 3. Architecture & File Structure
- Standard Next.js App Router conventions: `src/app`.
- Role-segmented workspace route groups:
  - `src/app/(auth)/...` (Unified sunlit split-screen animated horological login, SaaS buyer pricing modal, tenant registration, and environment selector)
  - `src/app/(dashboard)/dashboard/...` (Live Owner KPIs, Rasheed's Mobile Phone View toggle, Weekly Sales vs. Expenses chart, Fast-Moving watches, and Low Stock alerts)
  - `src/app/(dashboard)/pos/...` (Dual-Mode Wholesale/Retail POS across 3 Cashier Counters, barcode scanner, discounts, and 80mm thermal invoice + warranty printer)
  - `src/app/(dashboard)/inventory/...` (Watch SKU catalogue with full-bleed image cards, dual pricing, stock adjustments, and watch-strap thermal barcode tag generator)
  - `src/app/(dashboard)/returns/...` (Completed Invoices archive, Wholesale & Retail Returns processing, stock restock vs. quarantine, and automated Credit Notes)
  - `src/app/(dashboard)/ledgers/...` (Debtors — Island-Wide Wholesale Buyer Credits and Creditors — Watch Importers & Supplier Payables)
  - `src/app/(dashboard)/expenses/...` (Daily Shop Operational Expenses ledger)
  - `src/app/(dashboard)/reports/...` (Daily / Weekly / Monthly P&L Reports engine, Brand Performance, Cashier Performance, and CSV/PDF/Print export)
  - `src/app/(dashboard)/admin/...` (Users & Roles granular access control for Owner + 3 Cashiers, System Settings, AI Feature Master Toggle, and JSON backup/restore)
- Reusable, mobile-optimized UI components in `src/components/ui` and `src/components/shared`.
- Firebase configurations, database rules, and data mappers in `src/lib/firebase`.
- Strict client boundary separation (`"use client"`) for real-time RTDB listeners, multi-counter POS cart state, barcode keyboard listeners, animated login showcase, and interactive analytics panels.

## 4. Step-by-Step Implementation Phases

### Phase 1: Setup & Infrastructure
- Initialize Next.js 15 project with TypeScript and Tailwind CSS.
- Configure Firebase Admin and Client SDKs.
- Firestore Constraint: Use Firestore EXCLUSIVELY for the root `users` collection (`/users/{userId}`). No other data may reside in Firestore.
- Realtime Database (RTDB) Constraint:
  - Mirror every `users` entry to RTDB under `/users/{userId}`.
  - Store all operational entities under hierarchical nodes prefixed by environment and root administrator:
    `/{env}/{superUserId}/...`
    where `{env}` is dynamically toggled (`Live` or `Test`).

### Phase 2: Authentication, Security & Global Header Controls
- **Unified Sunlit Split-Screen Login & SaaS Buyer Showcase (`/(auth)/login`):**
  - Strictly zero dark colors: render a single continuous sunlit ivory & champagne-gold canvas (`from-[#FFFDF9] via-[#FEF8E8] to-[#F3F7FC]`) split 50/50 on desktop (`< 1024px` stacks vertically).
  - **Left Panel (50%):** Animated luxury mechanical watch medallion with counter-rotating SVG escapement gears, sweeping rose-gold second hand, floating light-glass metric pills (3 Counters Live Sync, Wholesale LKR 3,500 ↔ Retail LKR 7,500, AI Restock Radar, Barcode + Warranty), auto-rotating SaaS value proposition slides, and a **"Buy / License This SaaS"** pricing modal for prospective watch shop buyers.
  - **Right Panel (50%):** Frosted-pearl glass merchant login panel featuring quick role/terminal preset tabs (**Owner (Rasheed)**, **Cashier 01**, **Cashier 02**, **Cashier 03**), Email/Terminal ID & Password/PIN inputs, Google OAuth, and one-click instant preview access.
- Sign-Up form collecting Display Name, Email, Password, dynamic `{env}` selection (`Live | Test`), assigned `{Admin Name}` / Tenant, and initial Role (`Owner`, `Manager`, `Cashier`).
- Google OAuth provider integration alongside standard Email/Password authentication.
- Post-auth role routing: dynamically route authenticated users to their corresponding default workspace upon session validation (`Owner` and `Manager` to Live Dashboard; `Cashier 01/02/03` directly to POS Billing locked to their assigned counter).
- **Persistent Desktop Left Sidebar & Global Header Bar across all authenticated views:**
  - **Desktop Left Sidebar (`w-64`, crisp white `bg-white border-r border-slate-200`):** Capital Watch brand identity (`No. 164, 2nd Cross Street, Pettah, Colombo • 077 155 6949`), active user badge, all 8 core navigation links with live count badges, live **3 / 3 POS Terminals Online** status footer, and Sign Out / Switch User button.
  - **Global Search (`Ctrl + K`):** Command palette allowing instant search across watch SKUs, barcodes, sales invoices, wholesale dealers (Debtors), watch suppliers (Creditors), and expenses from anywhere in the app.
  - **Live Clock & Date Indicator:** Real-time system timestamp display.
  - **Active Cashier Counter Selector:** Switch or view active terminal (`Cashier 01 - Front Desk`, `Cashier 02 - Wholesale`, `Cashier 03 - Express`).
  - **Button-Enabled AI Features Master Toggle (`AI Features: ON / OFF`):** Single header/settings switch persisted to `/{env}/{superUserId}/settings/aiFeaturesEnabled` that instantly shows or hides all AI banners, POS margin guardrails, and restock insights across the app.
  - **Owner Mobile Phone View Toggle (`Rasheed's Phone View`):** Responsive mobile command preview mode allowing the owner to inspect real-time shop performance in a phone-optimized card layout.
  - **Smart Action Centre (Notification Bell):** Real-time alert drawer displaying urgent operational notifications categorized into tabs: *All*, *Low Stock Watches*, *Overdue Debtors*, *Upcoming Creditor Dues*, and *Wholesale Returns*.
  - **Role Switcher & Profile Selector:** Header dropdown allowing authorized owners/testers to switch between pre-configured role profiles to verify access rules in real time:
    - **Owner** (e.g., *Rasheed · Owner* — Full access to all modules, 3-counter overview, AI toggle, user permissions, and system settings)
    - **Cashier 01** (e.g., *Ahamed · Front Desk Retail Cashier*)
    - **Cashier 02** (e.g., *Fazil · Wholesale Dealer Desk Cashier*)
    - **Cashier 03** (e.g., *Nuwan · Express Counter & Returns Cashier*)
- Enforce granular RTDB security rules:
  - Isolate every tenant strictly under `/{env}/{superUserId}/...`.
  - Validate both module-level access and action-level permission flags across wholesale/retail price overrides, bill/line discounts, credit billing limits, wholesale returns/credit notes, manual stock adjustments, and JSON backups.

### Phase 3: Core SaaS Features

#### 1. Live Dashboard & Owner Mobile Command Module
- **Real-Time Key Performance Indicators (KPIs):**
  - *Today's Sales (3 Counters):* Combined revenue across all 3 cashier counters with live **Wholesale vs. Retail** revenue split (LKR).
  - *Today's Expenses:* Cumulative daily shop expenses (utilities, staff welfare, Pettah courier/logistics, thermal rolls).
  - *Net Cash Surplus:* Live calculation of Today's Sales minus Today's Expenses.
  - *Debtors Receivable:* Total outstanding credit owed by island-wide wholesale dealers with quick navigation to the Debtors ledger.
  - *Creditors Payable:* Total outstanding balance owed to watch importers/suppliers with next due date alert.
- **Interactive Visual Analytics & Alerts:**
  - *Weekly Sales vs. Expenses Analysis:* 7-day stacked comparative bar chart comparing Wholesale sales, Retail sales, and Daily Expenses.
  - *3-Cashier Counter Live Sales Breakdown:* Individual live sales totals for `Cashier 01 - Front Desk`, `Cashier 02 - Wholesale`, and `Cashier 03 - Express`.
  - *Low Stock Alerts Panel:* Actionable alert cards listing every watch SKU at or below its `lowStockThreshold`.
  - *Fast-Moving & Top-Selling Watches Showcase:* Ranked 30-day bestsellers rendered as **full-bleed watch image cards** with bright frosted-white glass (`bg-white/94 backdrop-blur-md`) overlays showing SKU, stock count, Wholesale Price, and Retail Price; clicking any card adds it directly to POS.
  - *Optional AI Restock & Margin Intelligence Banner (visible only when `aiFeaturesEnabled === true`):* Highlights fast-moving depletion rates, wholesale/retail revenue mix, and suggested warehouse reorder quantities.

#### 2. Dual-Mode POS Billing System (3 Cashier Counters)
- **Instant Wholesale ↔ Retail Pricing Engine:**
  - One-click mode toggle between **Retail (Walk-in)** (e.g., Men's Chronograph @ `LKR 7,500`) and **Wholesale (Dealer)** (e.g., Men's Chronograph @ `LKR 3,500`). Switching mode automatically recalculates every item in the active cart using the corresponding tier price.
- **Watch Catalog, Barcode Scanner & Full-Bleed Image Cards:**
  - Hardware USB/Bluetooth barcode scanner input (`barcode` or `sku` exact match auto-adds to cart on Enter) plus instant search by Brand or Model.
  - Every product tile displays the watch's full-bleed background photograph with bright frosted-white top badges (Brand + Stock/Low Stock) and a frosted-white bottom pricing bar showing the active tier price and `+ Add to Bill`.
- **Flexible Discounts & Multi-Payment Checkout:**
  - Supports both **Line-Item Discounts (LKR)** per watch SKU and **Overall Bill Discount (LKR)** for **both Wholesale and Retail** bills (gated by the user's *Allow bill discounts* permission flag).
  - Supports 4 concurrent held bill tabs (`Bill 1`–`Bill 4`) across the 3 Cashier Counters.
  - Customer binding: *Walk-in Customer* (Name + Mobile for warranty registration) in Retail mode, or registered *Island-Wide Wholesale Dealer* selector (showing live balance & credit limit) in Wholesale mode.
  - Payment Methods: **Cash**, **Card**, **Bank Transfer**, and **Debtor Credit** (automatically checks credit limit and appends the billed total to the selected dealer's Debtors Ledger balance).
  - *Optional AI Margin Guardrail (when `aiFeaturesEnabled === true`):* Warns cashiers if wholesale discounts threaten import cost margins or suggests retail cross-sell accessories (e.g., leather straps/batteries).
- **80mm Thermal Tax Invoice & Official Watch Warranty Certificate:**
  - Printable 80mm thermal receipt modal displaying **CAPITAL WATCH**, address (`No. 164, 2nd Cross Street, Pettah, Colombo`), Tel (`077 155 6949 - Rasheed`), `WHOLESALE` / `RETAIL` invoice header, Counter ID, itemized quantities/discounts, net total, payment method, and an embedded **Official Watch Warranty Certificate** covering movement & battery defects.

#### 3. Watch Inventory & Barcode Generation Module
- **Full-Bleed Image Inventory Catalogue:**
  - Displays every watch SKU as a responsive visual card with full-bleed watch photography, Brand badge, In Stock / Low Stock badge, SKU, Barcode, Warranty duration (`6M` / `12M` / `24M`), Wholesale Price, Retail Price, inline `- / +` stock adjustment controls, and a `Print Barcode` action.
  - Filter bar supporting text search (Brand, Model, SKU, Barcode), Category tabs (`ALL`, `MEN`, `WOMEN`, `SMART`, `UNISEX`, `ACCESSORY`), Low Stock filter, and **CSV Export**.
- **Inventory Mutation Modals:**
  - **`+ Add New Watch SKU` Modal:** Captures Brand, Model Name, Category, SKU (auto-generated if blank), Barcode (auto-generated if blank), Cost Price (LKR), Wholesale Price (LKR), Retail Price (LKR), Opening Stock, Low-Stock Threshold, Warranty Months, and Watch Image URL/Upload.
  - **`Stock Adjustment` Modal:** Audited stock inflow/outflow adjustments (new import shipment, damaged stock, showroom transfer) with mandatory reason notes.
- **Watch-Strap Thermal Barcode Sticker Generator:**
  - Modal generating compact watch-strap/jewelry thermal barcode labels containing `CAPITAL WATCH • PETTAH`, Brand/Model, scannable barcode bars + numeric code, SKU, and Retail Price ready for thermal label printers.

#### 4. Sales Invoices & Wholesale Returns (RMA / Credit Notes) Module
- **Completed Invoices Ledger:**
  - Searchable invoice history showing Invoice No (e.g., `CW-2026-1042`), Mode (`WHOLESALE` / `RETAIL`), Cashier Counter, Customer/Dealer Name, Date/Time, Payment Method, Net Total, Status (`COMPLETED` / `PARTIAL_RETURN` / `RETURNED`), and one-click **80mm Receipt Reprint**.
- **Wholesale & Retail Returns Workflow:**
  - Select any original invoice, enter return quantities per watch SKU (capped at billed quantity), and toggle **"Condition OK — Restore returned units to sellable inventory"** (checked = increments sellable stock; unchecked = routes to defective/repair quarantine).
  - Submitting automatically calculates the exact effective refund value (accounting for original line discounts), marks the invoice status, issues a **Credit Note**, and deducts the credit note amount directly from the wholesale dealer's **Debtors Ledger** balance.

#### 5. Debtors (Island-Wide Wholesale Buyers / Customer Credits) Module
- **Dealer Credit Accounts:**
  - Tracks island-wide wholesale dealers (e.g., Kandy, Kurunegala, Jaffna, Matara, Galle) with Business Name, Contact Person, Phone, City, Allocated Credit Limit (LKR), Current Outstanding Balance (LKR), credit limit utilization progress bar, and Last Activity timestamp.
- **Debtor Ledger & Settlement Reception:**
  - Double-entry chronological statement listing all credit wholesale invoices, issued return Credit Notes, and cash/bank/cheque settlements.
  - **Receive Dealer Payment Modal:** Records partial or full settlements and updates the dealer's balance and Dashboard receivables in real time.

#### 6. Creditors (Watch Importers & Supplier Credits) Module
- **Supplier Payables Directory:**
  - Manages local Pettah distributors and overseas watch importers with Supplier Name, Contact Person, Phone, Location/Origin, Supplier Credit Line (LKR), Upcoming Due Date, and Current Payable Balance (LKR).
- **Purchase Stock-In & Outgoing Settlements:**
  - Record new supplier purchase bills (auto-incrementing watch inventory stock and supplier payable balance) and record partial or full outgoing supplier payments via the **Pay Watch Supplier Modal**.

#### 7. Shop Expenses Module
- **Operational Expense Tracking:**
  - Quick entry form & ledger tracking daily shop costs by category (*Utilities & Rent*, *Logistics & Courier*, *Staff Welfare & Batta*, *Packaging & Thermal Rolls*, *Shop Maintenance*).
  - Automatically deducts recorded expenses from Today's Net Cash Surplus and Daily/Weekly/Monthly P&L Reports.

#### 8. Daily / Weekly / Monthly Reports & Financial Analytics Engine
- **Period & Custom Filter Bar:**
  - Instant period toggle (**DAILY**, **WEEKLY**, **MONTHLY**) plus custom Date Range (*From* / *To*), Sale Mode (*All* / *Wholesale* / *Retail*), and Cashier Counter filters.
  - Export toolbar supporting **Print Report**, **Download PDF**, and **Export CSV**.
- **Specialized Report Views:**
  1. **Profit & Loss (P&L) Summary:** Gross Revenue (Wholesale + Retail), Cost of Goods Sold, Shop Expenses, Net Profit, and Net Operating Margin %.
  2. **Fast-Moving & Top-Selling Watches:** 30-day/period velocity leaderboard by units sold and gross margin contribution.
  3. **Low Stock & Dead Stock Report:** Items below reorder threshold alongside slow-moving SKUs tying up capital.
  4. **3-Cashier Counter Performance:** Per-counter and per-cashier bill count, revenue, average bill value, and total discounts granted.
  5. **Payment Method Breakdown:** Reconciliation across Cash, Card, Bank Transfer, and Debtor Credit.
  6. **Brand Performance & Stock Valuation:** Inventory value at Cost, Wholesale, and Retail prices grouped by watch brand.
  7. **Debtors & Creditors Aging:** Receivables vs. payables summary highlighting overdue dealers and upcoming supplier due dates.
  8. **Wholesale Returns & Credit Notes Audit:** Complete log of returned watches, restocked vs. defective counts, and credited totals.

#### 9. Users, Roles (Owner + 3 Cashiers) & System Settings Module
- **Users & Granular Access Control (`Users & Roles`):**
  - Manage Owner and 3 Cashier Counter accounts with active status and assigned default counter.
  - **Module-Level Access Matrix:** Per-user checkboxes to enable/disable access to each module (*Live Dashboard*, *POS Billing*, *Inventory & Barcodes*, *Wholesale Returns*, *Debtors*, *Creditors*, *Shop Expenses*, *Reports & P&L*, *Users & Roles*, *System Settings*).
  - **Action-Level Permission Toggles:**
    - *Allow wholesale/retail price overrides*
    - *Allow line & bill discounts*
    - *Allow credit billing to Debtors*
    - *Allow wholesale returns & credit notes*
    - *Allow manual stock adjustments*
    - *Allow toggling AI Features*
- **System Settings & Database Lifecycle (`System Settings`):**
  - Editable business profile fields pre-seeded for **Capital Watch**: *Shop Name* (`Capital Watch`), *Owner Name* (`Rasheed`), *Phone Number* (`077 155 6949`), *Address* (`No. 164, 2nd Cross Street, Pettah, Colombo`), *Warranty Terms Text*, and *AI Features Master Toggle* (`aiFeaturesEnabled`).
  - **Data Backup & Demo Management:**
    - **Export Backup:** Serializes and downloads the complete tenant RTDB dataset as a timestamped `.json` backup file.
    - **Import Backup:** Validates and restores tenant database state from an uploaded `.json` backup file.
    - **Reset Demo Data:** Restores the tenant environment back to the clean Capital Watch demo seed dataset.

### Phase 4: Polish, Mobile Optimization & Real-Time Sync
- **Mobile Form-Factor Scaffolding (Owner Phone Access):**
  - Responsive navigation: Persistent `w-64` desktop left sidebar converts into a touch-friendly slide-out drawer on mobile viewports (`< 1024px`).
  - **Rasheed's Owner Mobile View:** Single-column KPI stack, swipeable 3-counter live sales summary, compact low-stock alerts, and full-bleed fast-moving watch cards optimized for one-handed phone monitoring.
  - POS and Inventory adaptive layouts: Multi-column watch image grids and POS checkout panels stack cleanly with sticky totals bars on smaller viewports.
- **Capital Watch Operational Data Model (RTDB):**
  - Store tenant metadata & feature flags under `/{env}/{superUserId}/settings` containing `shopName`, `ownerName`, `contactNumber`, `address`, `currency` (`"LKR"`), `warrantyFooter`, `aiFeaturesEnabled` (`boolean`), and `counters` (`["Cashier 01 - Front Desk", "Cashier 02 - Wholesale", "Cashier 03 - Express"]`).
  - Store watch catalogue items under `/{env}/{superUserId}/watches/{watchId}` containing `sku`, `barcode`, `brand`, `model`, `category` (`"MEN"` | `"WOMEN"` | `"UNISEX"` | `"SMART"` | `"ACCESSORY"`), `costPrice`, `wholesalePrice`, `retailPrice`, `stock`, `lowStockThreshold`, `warrantyMonths`, `sold30d`, `imageUrl`, and `updatedAt`.
  - Store POS invoices under `/{env}/{superUserId}/invoices/{invoiceId}` containing `invoiceNo`, `date`, `counterId`, `cashierId`, `mode` (`"RETAIL"` | `"WHOLESALE"`), `partyId`, `partyName`, `phone`, `items` (array of `{ productId, sku, name, qty, unitPrice, costPriceSnapshot, discount }`), `cartDiscount`, `grandTotal`, `grossProfit`, `paymentMethod` (`"CASH"` | `"CARD"` | `"BANK_TRANSFER"` | `"CREDIT"`), `status` (`"COMPLETED"` | `"PARTIAL_RETURN"` | `"RETURNED"`), and `createdAt`.
  - Store wholesale & retail returns under `/{env}/{superUserId}/returns/{returnId}` containing `originalInvoiceId`, `originalInvoiceNo`, `partyId`, `partyName`, `items` (array of `{ productId, sku, qty, refundUnitPrice }`), `totalCreditNote`, `restockInventory` (`boolean`), `processedBy`, and `createdAt`.
  - Store Debtors (wholesale dealers/credit customers) under `/{env}/{superUserId}/debtors/{debtorId}` containing `name`, `contact`, `phone`, `city`, `creditLimit`, `balance`, and `lastActivity`.
  - Store Creditors (watch importers/suppliers) under `/{env}/{superUserId}/creditors/{creditorId}` containing `name`, `contact`, `phone`, `city`, `creditLimit`, `balance`, and `dueDate`.
  - Store ledger settlement entries under `/{env}/{superUserId}/ledgerTransactions/{txId}` containing `partyType` (`"DEBTOR"` | `"CREDITOR"`), `partyId`, `type` (`"INVOICE_CREDIT"` | `"CREDIT_NOTE"` | `"SETTLEMENT"` | `"SUPPLIER_BILL"`), `amount`, `balanceAfter`, `referenceNo`, `note`, and `createdAt`.
  - Store shop expenses under `/{env}/{superUserId}/expenses/{expenseId}` containing `title`, `category`, `amount`, `date`, `recordedBy`, and `createdAt`.
  - Store per-user access matrices under `/{env}/{superUserId}/permissions/{userId}` containing `role`, `assignedCounter`, `modules` (map of module booleans), and `actions` (map of action booleans).
- **Real-Time Listeners:**
  - Bind Dashboard KPIs, 3-counter live sales totals, Watch inventory stock counts, Debtors & Creditors balances, Shop Expenses, and the `aiFeaturesEnabled` toggle to Firebase RTDB event listeners (`onValue` / `onChildChanged`) so Owner Rasheed's mobile phone view and all 3 Cashier Counters stay synchronized instantaneously without page reloads.

## 5. Design & Aesthetic Guidelines
- **Strict Light-Only Palette (Zero Dark Backgrounds or Dark Overlays):**
  - Primary Workspace Background: Crisp White (`#FFFFFF`) & Soft Cool Slate (`#F8FAFC`).
  - Login Canvas: Unified Sunlit Ivory & Champagne-Gold Gradient (`from-[#FFFDF9] via-[#FEF8E8] to-[#F3F7FC]`).
  - Primary Horological Brand Accent: Warm Amber / Gold (`#D97706` / `#F59E0B`).
  - Wholesale & Financial Positive Status: Emerald (`#059669` / `#ECFDF5`).
  - Low Stock, Expense & Creditor Alert Status: Rose (`#E11D48` / `#FFF1F2`).
- **Typography:** Inter (headings font weight 700/800/900, body font weight 400/500, monospace for barcodes, SKUs, and 80mm thermal receipts).
- **Layout & Visual Cards:**
  - Persistent `w-64` white desktop left navigation sidebar (`border-r border-slate-200`).
  - Soft-bordered white containers (`border border-slate-200 rounded-2xl shadow-sm`).
  - **Full-Bleed Watch Image Cards:** Every watch product card across Dashboard, POS, and Inventory displays the item's photograph filling the card background with bright frosted-white glass top badges (`bg-white/92 backdrop-blur-md`) and frosted-white bottom info bars (`bg-white/94 backdrop-blur-md`).
  - Modals use sunlit frosted backdrops (`bg-white/75 backdrop-blur-md`).

## 6. Coding Standards & Best Practices
- Strict TypeScript typing across all RTDB schemas, dual Wholesale/Retail pricing calculations, discount totals, credit limit checks, return credit notes, permission matrices, and React components.
- Zod validation schemas for:
  - Watch SKU creation & stock adjustment payloads (enforcing positive cost/wholesale/retail prices, non-negative stock, and valid barcode/SKU format).
  - POS invoice checkout payloads (verifying sufficient watch stock, non-negative line/bill discounts, valid payment method, and dealer credit limit compliance when `paymentMethod === "CREDIT"`).
  - Wholesale Return / Credit Note payloads (ensuring returned quantity does not exceed original billed quantity per SKU).
  - Debtor & Creditor settlement entries (enforcing positive settlement amounts not exceeding current balance).
  - Shop Expense entries (validating non-empty description, category, and positive LKR amount).
  - JSON backup import files prior to RTDB restoration.
- Cleanly detach all Firebase RTDB listeners on component unmount (`useEffect` cleanup).
- Error handling with localized error boundaries and light-glass toast notifications for insufficient stock, exceeded dealer credit limits, invalid return quantities, permission denials, and network failures.