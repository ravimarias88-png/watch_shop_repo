'use client';
// ============================================================================
// Business operations. Each validates its payload (Zod), enforces action-level
// permissions, then commits ONE atomic multi-path update to the backend.
// ============================================================================
import type {
  ActionKey,
  Creditor,
  Debtor,
  Expense,
  Invoice,
  LedgerTransaction,
  ModuleKey,
  PermissionEntry,
  ReturnRecord,
  Settings,
  StockAdjustment,
  TenantData,
  WatchItem,
  JoinRequest,
  Role
} from '../types';
import {
  backupSchema,
  checkoutSchema,
  expenseSchema,
  partySchema,
  returnSchema,
  settingsSchema,
  settlementSchema,
  stockAdjustmentSchema,
  supplierBillSchema,
  watchCreateSchema,
  zodMessage,
  type BackupFile,
  type CheckoutInput,
  type ExpenseInput,
  type PartyInput,
  type ReturnInput,
  type SettingsInput,
  type SettlementInput,
  type StockAdjustmentInput,
  type SupplierBillInput,
  type WatchCreateInput
} from '../schemas';
import { effectiveUnitRefund, returnedQtyByProduct } from '../pricing';
import { inc, type TenantBackend, type Updates } from './backend';
import { uid } from '../format';
import { buildPermissionEntry } from '../permissions';
import { DEFAULT_WATCH_IMAGE } from '../seed';
import type { z } from 'zod';

export class AppError extends Error {
  constructor(message: string, public code: 'VALIDATION' | 'PERMISSION' | 'STOCK' | 'CREDIT' | 'NOT_FOUND' | 'NETWORK' = 'VALIDATION') {
    super(message);
    this.name = 'AppError';
  }
}

export interface Actor {
  uid: string;
  name: string;
}

export interface EffectivePermissions {
  isOwner: boolean;
  modules: Record<ModuleKey, boolean>;
  actions: Record<ActionKey, boolean>;
}

export interface OpContext {
  data: TenantData;
  backend: TenantBackend;
  actor: Actor;
  perms: EffectivePermissions;
}

function parse<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const res = schema.safeParse(input);
  if (!res.success) throw new AppError(zodMessage(res.error), 'VALIDATION');
  return res.data;
}

function requireAction(ctx: OpContext, action: ActionKey, label: string) {
  if (!ctx.perms.isOwner && !ctx.perms.actions[action]) {
    throw new AppError(`Permission denied: ${label}. Ask the owner to enable it in Users & Roles.`, 'PERMISSION');
  }
}

function requireModule(ctx: OpContext, mod: ModuleKey, label: string) {
  if (!ctx.perms.isOwner && !ctx.perms.modules[mod]) {
    throw new AppError(`Permission denied: no access to ${label}.`, 'PERMISSION');
  }
}

async function commit(ctx: OpContext, updates: Updates) {
  try {
    await ctx.backend.update(updates);
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : String(e);
    if (/permission/i.test(msg)) throw new AppError('Permission denied by database security rules.', 'PERMISSION');
    throw new AppError('Network failure — the change could not be saved. Please retry.', 'NETWORK');
  }
}

const newTxId = () => uid('tx');

// ---------------------------------------------------------------------------
// POS checkout
// ---------------------------------------------------------------------------
export async function checkout(ctx: OpContext, input: CheckoutInput): Promise<Invoice> {
  requireModule(ctx, 'pos', 'POS Billing');
  const p = parse(checkoutSchema, input);
  const { data } = ctx;

  const hasLineDiscount = p.lines.some((l) => l.discount > 0);
  if ((hasLineDiscount || p.cartDiscount > 0) && !ctx.perms.isOwner && !ctx.perms.actions.discounts) {
    throw new AppError('Permission denied: line & bill discounts are not enabled for your profile.', 'PERMISSION');
  }

  // Stock sufficiency
  const qtyByProduct = new Map<string, number>();
  p.lines.forEach((l) => qtyByProduct.set(l.productId, (qtyByProduct.get(l.productId) || 0) + l.qty));
  for (const [pid, qty] of qtyByProduct) {
    const w = data.watches[pid];
    if (!w) throw new AppError('A watch in the cart no longer exists in inventory.', 'NOT_FOUND');
    if (w.stock < qty) throw new AppError(`Insufficient stock: ${w.brand} ${w.model} has only ${w.stock} pcs available.`, 'STOCK');
  }

  // Price overrides
  for (const l of p.lines) {
    const w = data.watches[l.productId];
    const tier = p.mode === 'WHOLESALE' ? w.wholesalePrice : w.retailPrice;
    if (l.unitPrice !== tier) requireAction(ctx, 'priceOverride', 'wholesale/retail price override');
    if (l.discount > l.unitPrice * l.qty) throw new AppError(`Line discount on ${w.sku} exceeds the line value.`, 'VALIDATION');
  }

  const subtotal = p.lines.reduce((s, l) => s + l.unitPrice * l.qty - l.discount, 0);
  if (p.cartDiscount > subtotal) throw new AppError('Bill discount cannot exceed the bill subtotal.', 'VALIDATION');
  const grandTotal = Math.max(0, subtotal - p.cartDiscount);
  const cost = p.lines.reduce((s, l) => s + data.watches[l.productId].costPrice * l.qty, 0);

  let dealer: Debtor | null = null;
  if (p.debtorId) {
    dealer = data.debtors[p.debtorId] || null;
    if (!dealer) throw new AppError('Selected dealer was not found.', 'NOT_FOUND');
  }
  if (p.paymentMethod === 'CREDIT') {
    requireAction(ctx, 'creditBilling', 'credit billing to Debtors');
    if (!dealer) throw new AppError('Debtor Credit requires a registered dealer.', 'CREDIT');
    const available = dealer.creditLimit - dealer.balance;
    if (grandTotal > available) {
      throw new AppError(
        `Credit limit exceeded for ${dealer.name}: available LKR ${Math.max(0, available).toLocaleString()} vs bill LKR ${grandTotal.toLocaleString()}.`,
        'CREDIT'
      );
    }
  }

  const seq = await ctx.backend.reserveSequence('invoiceSeq');
  const now = Date.now();
  const id = `inv-${seq}-${now.toString(36)}`;
  const invoice: Invoice = {
    id,
    invoiceNo: `CW-${new Date(now).getFullYear()}-${seq}`,
    date: new Date(now).toISOString(),
    counterId: p.counterId,
    cashierId: ctx.actor.uid,
    cashierName: ctx.actor.name,
    mode: p.mode,
    partyId: dealer?.id ?? null,
    partyName:
      p.mode === 'WHOLESALE' && dealer
        ? `${dealer.name} (${dealer.contact})`
        : p.customerName.trim()
        ? p.customerName.trim() === 'Walk-in Customer'
          ? 'Walk-in Customer'
          : `${p.customerName.trim()} (Walk-in)`
        : 'Walk-in Customer',
    phone: dealer?.phone || p.customerPhone || 'N/A',
    items: p.lines.map((l) => {
      const w = data.watches[l.productId];
      return {
        productId: w.id,
        sku: w.sku,
        name: `${w.brand} ${w.model}`,
        qty: l.qty,
        unitPrice: l.unitPrice,
        costPriceSnapshot: w.costPrice,
        discount: l.discount,
        warrantyMonths: w.warrantyMonths
      };
    }),
    cartDiscount: p.cartDiscount,
    grandTotal,
    grossProfit: grandTotal - cost,
    paymentMethod: p.paymentMethod as Invoice['paymentMethod'],
    status: 'COMPLETED',
    createdAt: now
  };

  const updates: Updates = { [`invoices/${id}`]: invoice };
  for (const [pid, qty] of qtyByProduct) {
    updates[`watches/${pid}/stock`] = inc(-qty);
    updates[`watches/${pid}/sold30d`] = inc(qty);
    updates[`watches/${pid}/updatedAt`] = now;
  }
  if (dealer) {
    updates[`debtors/${dealer.id}/lastActivity`] = now;
    if (p.paymentMethod === 'CREDIT') {
      const balanceAfter = dealer.balance + grandTotal;
      updates[`debtors/${dealer.id}/balance`] = inc(grandTotal);
      const txId = newTxId();
      updates[`ledgerTransactions/${txId}`] = {
        id: txId,
        partyType: 'DEBTOR',
        partyId: dealer.id,
        type: 'INVOICE_CREDIT',
        amount: grandTotal,
        balanceAfter,
        referenceNo: invoice.invoiceNo,
        note: `Credit wholesale invoice (${p.counterId})`,
        createdAt: now
      } satisfies LedgerTransaction;
    }
  }
  await commit(ctx, updates);
  return invoice;
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------
export async function addWatch(ctx: OpContext, input: WatchCreateInput): Promise<WatchItem> {
  requireModule(ctx, 'inventory', 'Inventory');
  const p = parse(watchCreateSchema, input);
  const existing = Object.values(ctx.data.watches);
  let sku = p.sku;
  if (!sku) {
    const prefix = { MEN: 'MN', WOMEN: 'WM', SMART: 'SM', UNISEX: 'UX', ACCESSORY: 'AC' }[p.category as WatchItem['category']] || 'GN';
    let n = 101 + existing.length;
    do sku = `CW-${prefix}-${n++}`;
    while (existing.some((w) => w.sku === sku));
  }
  let barcode = p.barcode;
  if (!barcode) {
    let n = 8901101 + existing.length;
    do barcode = String(n++);
    while (existing.some((w) => w.barcode === barcode));
  }
  if (existing.some((w) => w.sku.toUpperCase() === sku.toUpperCase())) throw new AppError(`SKU ${sku} already exists.`);
  if (existing.some((w) => w.barcode === barcode)) throw new AppError(`Barcode ${barcode} already exists.`);

  const now = Date.now();
  const id = uid('w');
  const watch: WatchItem = {
    id,
    sku,
    barcode,
    brand: p.brand,
    model: p.model,
    category: p.category as WatchItem['category'],
    costPrice: p.costPrice,
    wholesalePrice: p.wholesalePrice,
    retailPrice: p.retailPrice,
    stock: p.stock,
    quarantineStock: 0,
    lowStockThreshold: p.lowStockThreshold,
    warrantyMonths: p.warrantyMonths,
    sold30d: 0,
    imageUrl: p.imageUrl || DEFAULT_WATCH_IMAGE,
    updatedAt: now
  };
  const updates: Updates = { [`watches/${id}`]: watch };
  if (p.stock > 0) {
    const adjId = uid('adj');
    updates[`stockAdjustments/${adjId}`] = {
      id: adjId, productId: id, sku, delta: p.stock, reason: 'Opening Stock', note: 'Initial stock on SKU creation',
      stockAfter: p.stock, performedBy: ctx.actor.name, createdAt: now
    } satisfies StockAdjustment;
  }
  await commit(ctx, updates);
  return watch;
}

export async function updateWatch(ctx: OpContext, id: string, patch: Partial<Omit<WatchItem, 'id' | 'stock'>>) {
  requireModule(ctx, 'inventory', 'Inventory');
  const current = ctx.data.watches[id];
  if (!current) throw new AppError('Watch not found.', 'NOT_FOUND');
  if (patch.wholesalePrice != null || patch.retailPrice != null || patch.costPrice != null) {
    requireAction(ctx, 'priceOverride', 'editing wholesale/retail prices');
  }
  // Validate the merged result with the same rules as SKU creation.
  const merged = { ...current, ...patch };
  parse(watchCreateSchema, { ...merged, stock: current.stock, imageUrl: merged.imageUrl || '' });
  const others = Object.values(ctx.data.watches).filter((w) => w.id !== id);
  if (patch.sku && others.some((w) => w.sku.toUpperCase() === patch.sku!.toUpperCase())) throw new AppError(`SKU ${patch.sku} already exists.`);
  if (patch.barcode && others.some((w) => w.barcode === patch.barcode)) throw new AppError(`Barcode ${patch.barcode} already exists.`);
  const updates: Updates = {};
  Object.entries(patch).forEach(([k, v]) => (updates[`watches/${id}/${k}`] = v));
  updates[`watches/${id}/updatedAt`] = Date.now();
  await commit(ctx, updates);
}

export async function adjustStock(ctx: OpContext, input: StockAdjustmentInput): Promise<StockAdjustment> {
  requireAction(ctx, 'stockAdjust', 'manual stock adjustments');
  const p = parse(stockAdjustmentSchema, input);
  const w = ctx.data.watches[p.productId];
  if (!w) throw new AppError('Watch not found.', 'NOT_FOUND');
  if (w.stock + p.delta < 0) throw new AppError(`Cannot remove ${Math.abs(p.delta)} pcs — only ${w.stock} in stock.`, 'STOCK');
  const now = Date.now();
  const id = uid('adj');
  const adj: StockAdjustment = {
    id, productId: w.id, sku: w.sku, delta: p.delta, reason: p.reason, note: p.note,
    stockAfter: w.stock + p.delta, performedBy: ctx.actor.name, createdAt: now
  };
  await commit(ctx, {
    [`watches/${w.id}/stock`]: inc(p.delta),
    [`watches/${w.id}/updatedAt`]: now,
    [`stockAdjustments/${id}`]: adj
  });
  return adj;
}

// ---------------------------------------------------------------------------
// Returns & credit notes
// ---------------------------------------------------------------------------
export async function processReturn(ctx: OpContext, input: ReturnInput): Promise<ReturnRecord> {
  requireAction(ctx, 'returns', 'wholesale returns & credit notes');
  const p = parse(returnSchema, input);
  const inv = ctx.data.invoices[p.invoiceId];
  if (!inv) throw new AppError('Original invoice not found.', 'NOT_FOUND');
  const already = returnedQtyByProduct(inv.id, Object.values(ctx.data.returns));

  const items: ReturnRecord['items'] = [];
  for (const item of inv.items) {
    const q = p.quantities[item.productId] || 0;
    if (q <= 0) continue;
    const remaining = item.qty - (already[item.productId] || 0);
    if (q > remaining) {
      throw new AppError(`Invalid return quantity for ${item.sku}: only ${remaining} of ${item.qty} billed units remain returnable.`, 'VALIDATION');
    }
    items.push({ productId: item.productId, sku: item.sku, name: item.name, qty: q, refundUnitPrice: Math.round(effectiveUnitRefund(inv, item) * 100) / 100 });
  }
  if (!items.length) throw new AppError('Enter at least 1 unit quantity to return.', 'VALIDATION');

  const total = Math.round(items.reduce((s, i) => s + i.refundUnitPrice * i.qty, 0));
  const seq = await ctx.backend.reserveSequence('returnSeq');
  const now = Date.now();
  const id = `ret-${seq}-${now.toString(36)}`;
  const record: ReturnRecord = {
    id,
    creditNoteNo: `CN-${new Date(now).getFullYear()}-${seq}`,
    originalInvoiceId: inv.id,
    originalInvoiceNo: inv.invoiceNo,
    partyId: inv.partyId,
    partyName: inv.partyName,
    items,
    totalCreditNote: total,
    restockInventory: p.restockInventory,
    processedBy: ctx.actor.name,
    createdAt: now
  };

  const totalBilled = inv.items.reduce((s, i) => s + i.qty, 0);
  const totalReturned = Object.values(already).reduce((s, n) => s + n, 0) + items.reduce((s, i) => s + i.qty, 0);
  const updates: Updates = {
    [`returns/${id}`]: record,
    [`invoices/${inv.id}/status`]: totalReturned >= totalBilled ? 'RETURNED' : 'PARTIAL_RETURN'
  };
  items.forEach((it) => {
    if (!ctx.data.watches[it.productId]) return;
    if (p.restockInventory) updates[`watches/${it.productId}/stock`] = inc(it.qty);
    else updates[`watches/${it.productId}/quarantineStock`] = inc(it.qty);
    updates[`watches/${it.productId}/sold30d`] = inc(-it.qty);
    updates[`watches/${it.productId}/updatedAt`] = now;
  });

  const dealer = inv.partyId ? ctx.data.debtors[inv.partyId] : null;
  if (dealer) {
    const deduct = Math.min(total, dealer.balance);
    if (deduct > 0) {
      updates[`debtors/${dealer.id}/balance`] = inc(-deduct);
      const txId = newTxId();
      updates[`ledgerTransactions/${txId}`] = {
        id: txId, partyType: 'DEBTOR', partyId: dealer.id, type: 'CREDIT_NOTE', amount: deduct,
        balanceAfter: dealer.balance - deduct, referenceNo: record.creditNoteNo,
        note: `Return against ${inv.invoiceNo}${p.restockInventory ? ' (restocked)' : ' (quarantined)'}`, createdAt: now
      } satisfies LedgerTransaction;
    }
    updates[`debtors/${dealer.id}/lastActivity`] = now;
  }
  await commit(ctx, updates);
  return record;
}

// ---------------------------------------------------------------------------
// Debtors & Creditors
// ---------------------------------------------------------------------------
export async function addDebtor(ctx: OpContext, input: PartyInput): Promise<Debtor> {
  requireModule(ctx, 'debtors', 'Debtors');
  const p = parse(partySchema, input);
  const id = uid('d');
  const debtor: Debtor = { id, name: p.name, contact: p.contact, phone: p.phone, city: p.city, creditLimit: p.creditLimit, balance: 0, lastActivity: Date.now() };
  await commit(ctx, { [`debtors/${id}`]: debtor });
  return debtor;
}

export async function updateDebtor(ctx: OpContext, id: string, input: PartyInput) {
  requireModule(ctx, 'debtors', 'Debtors');
  const p = parse(partySchema, input);
  const d = ctx.data.debtors[id];
  if (!d) throw new AppError('Dealer not found.', 'NOT_FOUND');
  await commit(ctx, { [`debtors/${id}/name`]: p.name, [`debtors/${id}/contact`]: p.contact, [`debtors/${id}/phone`]: p.phone, [`debtors/${id}/city`]: p.city, [`debtors/${id}/creditLimit`]: p.creditLimit });
}

export async function addCreditor(ctx: OpContext, input: PartyInput): Promise<Creditor> {
  requireModule(ctx, 'creditors', 'Creditors');
  const p = parse(partySchema, input);
  const id = uid('c');
  const creditor: Creditor = { id, name: p.name, contact: p.contact, phone: p.phone, city: p.city, creditLimit: p.creditLimit, balance: 0, dueDate: p.dueDate || '' };
  await commit(ctx, { [`creditors/${id}`]: creditor });
  return creditor;
}

export async function updateCreditor(ctx: OpContext, id: string, input: PartyInput) {
  requireModule(ctx, 'creditors', 'Creditors');
  const p = parse(partySchema, input);
  if (!ctx.data.creditors[id]) throw new AppError('Supplier not found.', 'NOT_FOUND');
  const updates: Updates = {
    [`creditors/${id}/name`]: p.name,
    [`creditors/${id}/contact`]: p.contact,
    [`creditors/${id}/phone`]: p.phone,
    [`creditors/${id}/city`]: p.city,
    [`creditors/${id}/creditLimit`]: p.creditLimit
  };
  if (p.dueDate) updates[`creditors/${id}/dueDate`] = p.dueDate;
  await commit(ctx, updates);
}

export async function recordSettlement(ctx: OpContext, input: SettlementInput): Promise<LedgerTransaction> {
  const p = parse(settlementSchema, input);
  const isDebtor = p.partyType === 'DEBTOR';
  requireModule(ctx, isDebtor ? 'debtors' : 'creditors', isDebtor ? 'Debtors' : 'Creditors');
  const party = isDebtor ? ctx.data.debtors[p.partyId] : ctx.data.creditors[p.partyId];
  if (!party) throw new AppError('Party not found.', 'NOT_FOUND');
  if (p.amount > party.balance) {
    throw new AppError(`Settlement of LKR ${p.amount.toLocaleString()} exceeds the current balance of LKR ${party.balance.toLocaleString()}.`, 'VALIDATION');
  }
  const now = Date.now();
  const txId = newTxId();
  const tx: LedgerTransaction = {
    id: txId,
    partyType: p.partyType,
    partyId: party.id,
    type: 'SETTLEMENT',
    amount: p.amount,
    balanceAfter: party.balance - p.amount,
    referenceNo: p.referenceNo || `${isDebtor ? 'RCPT' : 'PAY'}-${now.toString(36).toUpperCase()}`,
    note: p.note || (isDebtor ? 'Dealer payment received' : 'Supplier payment made'),
    method: p.method,
    createdAt: now
  };
  const node = isDebtor ? 'debtors' : 'creditors';
  const updates: Updates = { [`${node}/${party.id}/balance`]: inc(-p.amount), [`ledgerTransactions/${txId}`]: tx };
  if (isDebtor) updates[`debtors/${party.id}/lastActivity`] = now;
  await commit(ctx, updates);
  return tx;
}

export async function recordSupplierBill(ctx: OpContext, input: SupplierBillInput): Promise<LedgerTransaction> {
  requireModule(ctx, 'creditors', 'Creditors');
  const parsed = parse(supplierBillSchema, input);
  // Merge duplicate SKU lines so every unit is counted (multi-path updates are keyed by path).
  const merged = new Map<string, { productId: string; qty: number; unitCost: number }>();
  parsed.lines.forEach((l) => {
    const ex = merged.get(l.productId);
    if (ex) {
      const qty = ex.qty + l.qty;
      merged.set(l.productId, { productId: l.productId, qty, unitCost: (ex.unitCost * ex.qty + l.unitCost * l.qty) / qty });
    } else merged.set(l.productId, { ...l });
  });
  const p = { ...parsed, lines: [...merged.values()] };
  const c = ctx.data.creditors[p.creditorId];
  if (!c) throw new AppError('Supplier not found.', 'NOT_FOUND');
  const total = p.lines.reduce((s, l) => s + l.qty * l.unitCost, 0);
  const now = Date.now();
  const txId = newTxId();
  const tx: LedgerTransaction = {
    id: txId, partyType: 'CREDITOR', partyId: c.id, type: 'SUPPLIER_BILL', amount: total, balanceAfter: c.balance + total,
    referenceNo: p.referenceNo, note: `Stock-in: ${p.lines.reduce((s, l) => s + l.qty, 0)} pcs across ${p.lines.length} SKU(s)`, createdAt: now
  };
  const updates: Updates = {
    [`creditors/${c.id}/balance`]: inc(total),
    [`creditors/${c.id}/dueDate`]: p.dueDate,
    [`ledgerTransactions/${txId}`]: tx
  };
  for (const l of p.lines) {
    const w = ctx.data.watches[l.productId];
    if (!w) throw new AppError('A watch in the purchase bill was not found.', 'NOT_FOUND');
    updates[`watches/${w.id}/stock`] = inc(l.qty);
    updates[`watches/${w.id}/costPrice`] = l.unitCost;
    updates[`watches/${w.id}/updatedAt`] = now;
    const adjId = uid('adj');
    updates[`stockAdjustments/${adjId}`] = {
      id: adjId, productId: w.id, sku: w.sku, delta: l.qty, reason: 'Supplier Purchase', note: `${p.referenceNo} — ${c.name}`,
      stockAfter: w.stock + l.qty, performedBy: ctx.actor.name, createdAt: now
    } satisfies StockAdjustment;
  }
  await commit(ctx, updates);
  return tx;
}

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------
export async function addExpense(ctx: OpContext, input: ExpenseInput): Promise<Expense> {
  requireModule(ctx, 'expenses', 'Shop Expenses');
  const p = parse(expenseSchema, input);
  const id = uid('exp');
  const expense: Expense = { id, title: p.title, category: p.category as Expense['category'], amount: p.amount, date: p.date, recordedBy: ctx.actor.name, createdAt: Date.now() };
  await commit(ctx, { [`expenses/${id}`]: expense });
  return expense;
}

export async function deleteExpense(ctx: OpContext, id: string) {
  requireModule(ctx, 'expenses', 'Shop Expenses');
  if (!ctx.perms.isOwner) throw new AppError('Only the owner can delete expense entries.', 'PERMISSION');
  await commit(ctx, { [`expenses/${id}`]: null });
}

// ---------------------------------------------------------------------------
// Settings, AI flag & permissions
// ---------------------------------------------------------------------------
export async function updateSettings(ctx: OpContext, input: SettingsInput) {
  requireModule(ctx, 'settings', 'System Settings');
  const p = parse(settingsSchema, input);
  const updates: Updates = { 'settings/updatedAt': Date.now() };
  (Object.keys(p) as Array<keyof SettingsInput>).forEach((k) => (updates[`settings/${k}`] = p[k]));
  await commit(ctx, updates);
}

export async function updateCounters(ctx: OpContext, counters: string[]) {
  requireModule(ctx, 'settings', 'System Settings');
  const clean = counters.map((c) => c.trim()).filter(Boolean);
  if (!clean.length) throw new AppError('At least one cashier counter is required.');
  await commit(ctx, { 'settings/counters': clean, 'settings/updatedAt': Date.now() });
}

export async function setAiEnabled(ctx: OpContext, enabled: boolean) {
  requireAction(ctx, 'aiToggle', 'toggling AI Features');
  await commit(ctx, { 'settings/aiFeaturesEnabled': enabled, 'settings/updatedAt': Date.now() });
}

export async function savePermission(ctx: OpContext, entry: PermissionEntry) {
  requireModule(ctx, 'users', 'Users & Roles');
  if (entry.userId === ctx.actor.uid && ctx.perms.isOwner && (!entry.active || !entry.modules.users)) {
    throw new AppError('You cannot deactivate or remove Users & Roles access from the owner account.', 'PERMISSION');
  }
  await commit(ctx, { [`permissions/${entry.userId}`]: { ...entry, updatedAt: Date.now() } });
}

export async function approveJoinRequest(ctx: OpContext, req: JoinRequest, assignedCounter: string, role: Role) {
  requireModule(ctx, 'users', 'Users & Roles');
  const entry = buildPermissionEntry({
    userId: req.userId,
    displayName: req.displayName,
    email: req.email,
    role,
    roleTitle: role === 'Cashier' ? `${assignedCounter.split(' - ')[1] || 'Counter'} Cashier (${req.displayName})` : `${role} (${req.displayName})`,
    assignedCounter
  });
  await commit(ctx, { [`permissions/${req.userId}`]: entry, [`joinRequests/${req.userId}`]: null });
}

export async function rejectJoinRequest(ctx: OpContext, userId: string) {
  requireModule(ctx, 'users', 'Users & Roles');
  await commit(ctx, { [`joinRequests/${userId}`]: null });
}

// ---------------------------------------------------------------------------
// Backup / restore / demo reset
// ---------------------------------------------------------------------------
export function buildBackup(ctx: OpContext, env: 'Live' | 'Test', superUserId: string): BackupFile {
  requireModule(ctx, 'settings', 'System Settings');
  return { app: 'capital-watch', version: 1, exportedAt: Date.now(), env, superUserId, data: ctx.data as unknown as BackupFile['data'] };
}

export async function restoreBackup(ctx: OpContext, json: unknown): Promise<TenantData> {
  requireModule(ctx, 'settings', 'System Settings');
  if (!ctx.perms.isOwner) throw new AppError('Only the owner can restore backups.', 'PERMISSION');
  const file = parse(backupSchema, json);
  const data = file.data as unknown as TenantData;
  // Never lock the restoring owner out of their own tenant.
  const ownerPerm = ctx.data.permissions[ctx.actor.uid];
  if (ownerPerm) data.permissions = { ...(data.permissions || {}), [ctx.actor.uid]: ownerPerm };
  await ctx.backend.replaceAll(data);
  return data;
}

export async function replaceTenant(ctx: OpContext, data: TenantData) {
  if (!ctx.perms.isOwner) throw new AppError('Only the owner can reset tenant data.', 'PERMISSION');
  await ctx.backend.replaceAll(data);
}

export type SettingsPatch = Partial<Settings>;

