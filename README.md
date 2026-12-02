# Capital Watch — Wholesale & Retail Watch POS, Inventory & Credit Ledger SaaS

Multi-tenant, real-time watch wholesale/retail management for **Capital Watch**
(No. 164, 2nd Cross Street, Pettah, Colombo • 077 155 6949 • Owner: Rasheed) —
customisable for any watch or timepiece merchant.

Built from `capital_watch_skill.md` (spec) and `capital_watch_design_skill.tsx` (visual design).

## Stack
Next.js 15 (App Router) • TypeScript (strict) • Tailwind CSS v4 (light-only theme) • Firebase Auth (Email/Password + Google) •
Firestore (`/users` only) • Firebase Realtime Database (all operational data) • Zod • Lucide React • JsBarcode • jsPDF.

## Quick start
```bash
npm install
npm run dev          # http://localhost:3012
```
With no Firebase variables set, the app runs in **Demo mode**: a fully functional local real-time store
(browser `localStorage` + cross-tab `storage` events). Open several tabs signed in as different cashiers
to watch all 3 counters and the owner dashboard sync live.

### Demo credentials (login presets)
| Profile | Email / Terminal ID | PIN | Lands on |
|---|---|---|---|
| Owner (Rasheed) | rasheed@capitalwatch.lk | 771556949 | Live Dashboard |
| Cashier 01 — Front Desk (Ahamed) | counter1@capitalwatch.lk | 1001 | POS (Retail) |
| Cashier 02 — Wholesale (Fazil) | counter2@capitalwatch.lk | 2002 | POS (Wholesale, credit billing) |
| Cashier 03 — Express & Returns (Nuwan) | counter3@capitalwatch.lk | 3003 | POS + Returns |

Demo tenant ID (for staff self-registration in demo mode): `demo-rasheed`.

## Connecting Firebase (production)
1. Create a Firebase project; enable **Authentication** (Email/Password + Google), **Firestore** and **Realtime Database**.
2. Copy `.env.example` → `.env.local` and fill the `NEXT_PUBLIC_FIREBASE_*` values (incl. `DATABASE_URL`).
   Optionally fill `FIREBASE_ADMIN_*` (service account) for the `/api/session/verify` route handler.
3. Deploy security rules: `npx firebase-tools deploy --only database,firestore:rules`.
4. Register the owner at `/register` (role **Owner**). Live tenants start empty; **Test** tenants are seeded with the
   Capital Watch demo catalogue. Staff register with the owner's **Tenant ID** → the owner approves them in **Users & Roles**.

## Data model
- **Firestore**: only `/users/{uid}` (mirrored to RTDB `/users/{uid}`).
- **RTDB**: `/{env}/{superUserId}/{settings | watches | invoices | returns | debtors | creditors | ledgerTransactions | expenses | stockAdjustments | permissions | joinRequests}` where `{env}` is `Live` or `Test`.
- Every mutation is one atomic multi-path update; stock/balances use server-side `increment()`; invoice & credit-note
  numbers use RTDB transactions so 3 concurrent counters never collide.

## Architecture
```
src/app/(auth)/login, register        Sunlit split-screen login, SaaS pricing modal, tenant/staff registration
src/app/(dashboard)/…                 dashboard, pos, inventory, returns, ledgers/{debtors,creditors}, expenses, reports, admin/{users,settings}
src/app/api/{health,session/verify}   Route handlers (Admin SDK token verification)
src/lib/firebase                      client + admin SDK, RTDB paths, snapshot mappers
src/lib/data                          backends (RTDB / local), Zod-validated operations, TenantProvider (real-time listeners)
src/lib/auth, ui, pos                 AuthProvider, UI state (counter, phone view, palette), multi-counter held bills
src/lib/ai/insights.ts                Toggleable AI insights (restock radar, revenue mix, margin guardrail)
src/components/{ui,shared,<feature>}  Primitives, shell (sidebar/header/Ctrl+K/Action Centre/print modals), feature views
database.rules.json, firestore.rules  Tenant isolation + module/action-level permission rules
```
See `docs/CONTRACTS.md` for the internal module APIs.

## Key features
- 3 concurrent cashier counters, 4 held bills each, dual Wholesale ↔ Retail pricing, line & bill discounts, price overrides,
  Cash / Card / Bank / Debtor Credit (credit-limit enforced), USB/Bluetooth barcode scanning, 80mm thermal invoice + warranty certificate.
- Full-bleed watch image cards, watch-strap CODE128 thermal labels, audited stock adjustments, supplier purchase stock-in.
- Returns with exact effective refund (line + pro-rated bill discounts), restock vs quarantine, automatic credit notes & debtor ledger.
- Debtors / Creditors double-entry statements, settlements, aging. Daily/Weekly/Monthly P&L + 8 report views with Print/PDF/CSV.
- Granular per-user module & action permissions, owner Role Switcher ("view as"), AI master toggle, JSON backup/restore, demo reset.
- Owner phone view, Ctrl+K global search, Smart Action Centre alerts, mobile slide-out navigation.
