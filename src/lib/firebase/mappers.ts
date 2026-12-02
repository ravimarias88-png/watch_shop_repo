// Data mappers: normalise raw RTDB snapshots (which drop empty arrays/objects
// and may return arrays as index-keyed objects) into strict domain types.
import type {
  Creditor,
  Debtor,
  Expense,
  Invoice,
  JoinRequest,
  LedgerTransaction,
  PermissionEntry,
  ReturnRecord,
  Settings,
  StockAdjustment,
  TenantData,
  TenantNode,
  UserProfile,
  WatchItem
} from '../types';
import { createDefaultSettings } from '../seed';
import { buildPermissionEntry } from '../permissions';

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || d);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : v == null ? d : String(v));
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v.filter(Boolean) as T[]) : v && typeof v === 'object' ? (Object.values(v) as T[]) : []);
const rec = (v: unknown): Record<string, any> => (v && typeof v === 'object' ? (v as Record<string, any>) : {});

const mapRecord = <T>(raw: unknown, fn: (id: string, v: any) => T): Record<string, T> => {
  const out: Record<string, T> = {};
  Object.entries(rec(raw)).forEach(([id, v]) => {
    if (v && typeof v === 'object') out[id] = fn(id, v);
  });
  return out;
};

export const mapSettings = (raw: unknown): Settings => {
  const r = rec(raw);
  const base = createDefaultSettings();
  return {
    ...base,
    ...r,
    aiFeaturesEnabled: r.aiFeaturesEnabled === undefined ? base.aiFeaturesEnabled : Boolean(r.aiFeaturesEnabled),
    counters: arr<string>(r.counters).length ? arr<string>(r.counters) : base.counters,
    debtorCreditDays: num(r.debtorCreditDays, base.debtorCreditDays),
    invoiceSeq: num(r.invoiceSeq, base.invoiceSeq),
    returnSeq: num(r.returnSeq, base.returnSeq),
    currency: 'LKR'
  };
};

export const mapWatch = (id: string, v: any): WatchItem => ({
  id,
  sku: str(v.sku),
  barcode: str(v.barcode),
  brand: str(v.brand),
  model: str(v.model),
  category: (v.category || 'MEN') as WatchItem['category'],
  costPrice: num(v.costPrice),
  wholesalePrice: num(v.wholesalePrice),
  retailPrice: num(v.retailPrice),
  stock: num(v.stock),
  quarantineStock: num(v.quarantineStock),
  lowStockThreshold: num(v.lowStockThreshold),
  warrantyMonths: num(v.warrantyMonths, 12),
  sold30d: num(v.sold30d),
  imageUrl: str(v.imageUrl),
  updatedAt: num(v.updatedAt)
});

export const mapInvoice = (id: string, v: any): Invoice => ({
  id,
  invoiceNo: str(v.invoiceNo),
  date: str(v.date),
  counterId: str(v.counterId),
  cashierId: str(v.cashierId),
  cashierName: v.cashierName ? str(v.cashierName) : undefined,
  mode: v.mode === 'WHOLESALE' ? 'WHOLESALE' : 'RETAIL',
  partyId: v.partyId ? str(v.partyId) : null,
  partyName: str(v.partyName),
  phone: str(v.phone),
  items: arr<any>(v.items).map((it) => ({
    productId: str(it.productId),
    sku: str(it.sku),
    name: str(it.name),
    qty: num(it.qty),
    unitPrice: num(it.unitPrice),
    costPriceSnapshot: num(it.costPriceSnapshot),
    discount: num(it.discount),
    warrantyMonths: it.warrantyMonths != null ? num(it.warrantyMonths) : undefined
  })),
  cartDiscount: num(v.cartDiscount),
  grandTotal: num(v.grandTotal),
  grossProfit: num(v.grossProfit),
  paymentMethod: v.paymentMethod || 'CASH',
  status: v.status || 'COMPLETED',
  createdAt: num(v.createdAt)
});

export const mapReturn = (id: string, v: any): ReturnRecord => ({
  id,
  creditNoteNo: str(v.creditNoteNo, id),
  originalInvoiceId: str(v.originalInvoiceId),
  originalInvoiceNo: str(v.originalInvoiceNo),
  partyId: v.partyId ? str(v.partyId) : null,
  partyName: str(v.partyName),
  items: arr<any>(v.items).map((it) => ({
    productId: str(it.productId),
    sku: str(it.sku),
    name: it.name ? str(it.name) : undefined,
    qty: num(it.qty),
    refundUnitPrice: num(it.refundUnitPrice)
  })),
  totalCreditNote: num(v.totalCreditNote),
  restockInventory: Boolean(v.restockInventory),
  processedBy: str(v.processedBy),
  createdAt: num(v.createdAt)
});

export const mapDebtor = (id: string, v: any): Debtor => ({
  id,
  name: str(v.name),
  contact: str(v.contact),
  phone: str(v.phone),
  city: str(v.city),
  creditLimit: num(v.creditLimit),
  balance: num(v.balance),
  lastActivity: num(v.lastActivity)
});

export const mapCreditor = (id: string, v: any): Creditor => ({
  id,
  name: str(v.name),
  contact: str(v.contact),
  phone: str(v.phone),
  city: str(v.city),
  creditLimit: num(v.creditLimit),
  balance: num(v.balance),
  dueDate: str(v.dueDate)
});

export const mapLedgerTx = (id: string, v: any): LedgerTransaction => ({
  id,
  partyType: v.partyType === 'CREDITOR' ? 'CREDITOR' : 'DEBTOR',
  partyId: str(v.partyId),
  type: v.type || 'SETTLEMENT',
  amount: num(v.amount),
  balanceAfter: num(v.balanceAfter),
  referenceNo: str(v.referenceNo),
  note: str(v.note),
  method: v.method ? str(v.method) : undefined,
  createdAt: num(v.createdAt)
});

export const mapExpense = (id: string, v: any): Expense => ({
  id,
  title: str(v.title),
  category: v.category || 'Shop Maintenance',
  amount: num(v.amount),
  date: str(v.date),
  recordedBy: str(v.recordedBy),
  createdAt: num(v.createdAt)
});

export const mapStockAdjustment = (id: string, v: any): StockAdjustment => ({
  id,
  productId: str(v.productId),
  sku: str(v.sku),
  delta: num(v.delta),
  reason: str(v.reason),
  note: str(v.note),
  stockAfter: num(v.stockAfter),
  performedBy: str(v.performedBy),
  createdAt: num(v.createdAt)
});

export const mapPermission = (id: string, v: any): PermissionEntry => {
  const base = buildPermissionEntry({
    userId: id,
    displayName: str(v.displayName, 'User'),
    email: str(v.email),
    role: v.role || 'Cashier',
    roleTitle: str(v.roleTitle, v.role || 'Cashier'),
    assignedCounter: str(v.assignedCounter)
  });
  return {
    ...base,
    active: v.active !== false,
    modules: { ...base.modules, ...rec(v.modules) },
    actions: { ...base.actions, ...rec(v.actions) },
    updatedAt: num(v.updatedAt)
  };
};

export const mapJoinRequest = (id: string, v: any): JoinRequest => ({
  userId: id,
  displayName: str(v.displayName),
  email: str(v.email),
  role: v.role || 'Cashier',
  requestedAt: num(v.requestedAt)
});

export const NODE_MAPPERS: { [K in TenantNode]: (raw: unknown) => TenantData[K] } = {
  settings: mapSettings,
  watches: (raw) => mapRecord(raw, mapWatch),
  invoices: (raw) => mapRecord(raw, mapInvoice),
  returns: (raw) => mapRecord(raw, mapReturn),
  debtors: (raw) => mapRecord(raw, mapDebtor),
  creditors: (raw) => mapRecord(raw, mapCreditor),
  ledgerTransactions: (raw) => mapRecord(raw, mapLedgerTx),
  expenses: (raw) => mapRecord(raw, mapExpense),
  stockAdjustments: (raw) => mapRecord(raw, mapStockAdjustment),
  permissions: (raw) => mapRecord(raw, mapPermission),
  joinRequests: (raw) => mapRecord(raw, mapJoinRequest)
};

export const mapUserProfile = (uid: string, v: any): UserProfile => ({
  uid,
  displayName: str(v.displayName),
  email: str(v.email),
  role: v.role || 'Cashier',
  env: v.env === 'Test' ? 'Test' : 'Live',
  superUserId: str(v.superUserId, uid),
  tenantName: str(v.tenantName, 'Capital Watch'),
  assignedCounter: str(v.assignedCounter, 'Cashier 01 - Front Desk'),
  createdAt: num(v.createdAt)
});

/** Removes `undefined` recursively — RTDB rejects undefined values. */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => stripUndefined(v)) as unknown as T;
  if (value && typeof value === 'object' && !(value as any).__op) {
    const out: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) out[k] = stripUndefined(v);
    });
    return out as T;
  }
  return value;
}

