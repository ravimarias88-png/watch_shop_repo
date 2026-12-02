# Capital Watch — Developer Contracts (for feature module authors)

Project: Next.js 15 App Router + TypeScript (strict) + Tailwind CSS v4 + Firebase (RTDB/Firestore/Auth) with a local DEMO backend.
Spec: `capital_watch_skill.md` (READ the section for your module). Visual reference: `capital_watch_design_skill.tsx` (port its look & feel faithfully; it is a single-file prototype — DO NOT import from it).

## Hard rules
- Strictly LIGHT theme. Zero dark backgrounds/overlays. Palette: white/#F8FAFC surfaces, amber/gold accent (amber-500/600/700), emerald for wholesale/positive, rose for low-stock/expense/creditor alerts. Cards: `bg-white border border-slate-200 rounded-2xl shadow-sm`. Modals: use `<Modal>` (sunlit frosted backdrop already built in).
- Tailwind v4 is used (classes like `shadow-2xs`, `shadow-xs`, `rounded-xs` exist). Fonts: Inter (sans) + `font-mono` for SKUs/barcodes/receipts.
- Every feature component is a client component (`'use client'`).
- Do NOT edit shared/foundation files (`src/lib/**`, `src/components/ui/**`, `src/components/shared/**`, `src/app/(dashboard)/layout.tsx`). If you truly need a change there, describe it in your final report instead.
- Only create files under your assigned paths.
- Verify with `npx tsc --noEmit -p .` (fix errors in YOUR files; ignore errors in other in-progress module folders). Do NOT run `next build` or `next dev`.
- All mutations go through `ops.*` (they validate with Zod, enforce permissions, and commit atomic multi-path updates). Wrap calls in try/catch and show errors with `toastError(e)`; success with `toast('…')`.
- Gate UI affordances with `perms` (e.g. hide/disable discount inputs if `!perms.isOwner && !perms.actions.discounts`).

## Page file pattern
`src/app/(dashboard)/<route>/page.tsx` (server component, no 'use client'):
```tsx
import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { InventoryView } from '@/components/inventory/InventoryView';
export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="inventory"><InventoryView /></ModuleGuard>
    </Suspense>
  );
}
```
Feature code lives in `src/components/<feature>/…`. Read `?q=` deep-links (from the Ctrl+K palette / alerts) with `useSearchParams()` and use it as the initial search filter.

## Hooks & APIs
- `useTenant()` from `@/lib/data/TenantProvider` →
  `{ session, data, lists, perms, ops, actor, myPermission, viewAsUserId, backend }`
  - `data: TenantData` (records keyed by id; `data.settings` has shopName, ownerName, contactNumber, address, warrantyFooter, aiFeaturesEnabled, counters[], debtorCreditDays)
  - `lists`: pre-sorted arrays `{ watches, invoices (newest first), returns, debtors, creditors, ledger (newest first), expenses (newest first), stockAdjustments, permissions, joinRequests }`
  - `perms: { isOwner, modules: Record<ModuleKey,boolean>, actions: Record<ActionKey,boolean> }`
  - `session: { mode:'firebase'|'demo', uid, env:'Live'|'Test', superUserId, isOwner, profile }`
  - `ops`: checkout, addWatch, updateWatch, adjustStock, processReturn, addDebtor, updateDebtor, addCreditor, recordSettlement, recordSupplierBill, addExpense, deleteExpense, updateSettings, updateCounters, setAiEnabled, savePermission, approveJoinRequest, rejectJoinRequest, exportBackup, restoreBackup, resetDemoData. Signatures: see `src/lib/data/operations.ts` + payload schemas in `src/lib/schemas.ts`.
- `useUI()` from `@/lib/ui/UIProvider` → `{ activeCounter, mobileOwnerPreview, openReceipt(inv), openCreditNote(ret), openBarcode(watch), ... }` (the 80mm receipt, credit-note slip and barcode-label modals are already global — just call these).
- `usePos()` from `@/lib/pos/PosProvider` → held bills (4 per counter), `activeBill`, `setActiveIndex`, `setMode`, `setPaymentMethod`, `addItem(watch)`, `addByCode(code)`, `setLineQty`, `updateLine(pid,{itemDiscount|unitPriceOverride})`, `removeLine`, `clearBill`, `updateBill(patch)`.
- `useToast()` from `@/components/ui/Toast` → `{ toast(msg, kind?), toastError(err) }`.
- `useAlerts()` from `@/lib/alerts` → lowStock, overdueDebtors, upcomingDues, recentReturns.
- Pricing: `@/lib/pricing` → `tierPrice`, `unitPriceForLine`, `lineNet`, `computeCartTotals`, `effectiveUnitRefund`, `returnedQtyByProduct`, `sold30dMap`, `isLowStock`.
- AI (only render when `data.settings.aiFeaturesEnabled`): `@/lib/ai/insights` → `dashboardInsight`, `restockRadar`, `revenueMix`, `marginGuardrail`.
- Formatting: `@/lib/format` → `formatLKR`, `formatNumber`, `formatDateTime`, `toDateKey`, `todayKey`, `startOfDay`, `endOfDay`, `DAY_MS`, `relativeTime`, `cn`, `downloadCSV`, `downloadBlob`.
- UI primitives: `@/components/ui/primitives` → `Modal, Card, SectionHeader, Field, Input, Select, Textarea, Button, Toggle, Badge, StatCard, EmptyState, Segmented, ProgressBar, WatchImage, Spinner, inputClass`.
- Full-bleed watch cards: `@/components/ui/WatchCard` → `WatchCard, GlassBadge, DualPrice`. Barcode SVG: `@/components/ui/BarcodeSvg`.
- Types: `@/lib/types` (WatchItem, Invoice, Debtor, Creditor, LedgerTransaction, Expense, ReturnRecord, PermissionEntry, ModuleKey, ActionKey, MODULE_LABELS, ACTION_LABELS, EXPENSE_CATEGORIES, WATCH_CATEGORIES, PAYMENT_LABELS…).
- Demo data is generated by `src/lib/seed.ts` (30 days of invoices across 3 counters, consistent ledgers).

