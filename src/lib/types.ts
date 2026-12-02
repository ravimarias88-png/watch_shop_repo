// ============================================================================
// Capital Watch — Strict domain types (mirrors the RTDB data model)
// All operational entities live under /{env}/{superUserId}/...
// ============================================================================

export type Env = 'Live' | 'Test';
export type Role = 'Owner' | 'Manager' | 'Cashier';
export type SaleMode = 'RETAIL' | 'WHOLESALE';
export type PaymentMethod = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'CREDIT';
export type InvoiceStatus = 'COMPLETED' | 'PARTIAL_RETURN' | 'RETURNED';
export type WatchCategory = 'MEN' | 'WOMEN' | 'UNISEX' | 'SMART' | 'ACCESSORY';
export type PartyType = 'DEBTOR' | 'CREDITOR';
export type LedgerTxType = 'INVOICE_CREDIT' | 'CREDIT_NOTE' | 'SETTLEMENT' | 'SUPPLIER_BILL';
export type ExpenseCategory =
  | 'Utilities & Rent'
  | 'Logistics & Courier'
  | 'Staff Welfare & Batta'
  | 'Packaging & Thermal Rolls'
  | 'Shop Maintenance';

export const WATCH_CATEGORIES: WatchCategory[] = ['MEN', 'WOMEN', 'SMART', 'UNISEX', 'ACCESSORY'];
export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Utilities & Rent',
  'Logistics & Courier',
  'Staff Welfare & Batta',
  'Packaging & Thermal Rolls',
  'Shop Maintenance'
];
export const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CARD', 'BANK_TRANSFER', 'CREDIT'];
export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  CARD: 'Card',
  BANK_TRANSFER: 'Bank Transfer',
  CREDIT: 'Debtor Credit'
};

export const DEFAULT_COUNTERS = [
  'Cashier 01 - Front Desk',
  'Cashier 02 - Wholesale',
  'Cashier 03 - Express'
] as const;

// ---------------------------------------------------------------------------
// Firestore `/users/{uid}` (also mirrored to RTDB `/users/{uid}`)
// ---------------------------------------------------------------------------
export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: Role;
  env: Env;
  superUserId: string;
  tenantName: string;
  assignedCounter: string;
  createdAt: number;
}

// ---------------------------------------------------------------------------
// RTDB tenant nodes
// ---------------------------------------------------------------------------
export interface Settings {
  shopName: string;
  ownerName: string;
  contactNumber: string;
  address: string;
  currency: 'LKR';
  warrantyFooter: string;
  aiFeaturesEnabled: boolean;
  counters: string[];
  debtorCreditDays: number;
  invoiceSeq: number;
  returnSeq: number;
  updatedAt: number;
}

export interface WatchItem {
  id: string;
  sku: string;
  barcode: string;
  brand: string;
  model: string;
  category: WatchCategory;
  costPrice: number;
  wholesalePrice: number;
  retailPrice: number;
  stock: number;
  quarantineStock?: number;
  lowStockThreshold: number;
  warrantyMonths: number;
  sold30d: number;
  imageUrl: string;
  updatedAt: number;
}

export interface InvoiceItem {
  productId: string;
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
  costPriceSnapshot: number;
  discount: number;
  warrantyMonths?: number;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  date: string; // ISO date-time string
  counterId: string;
  cashierId: string;
  cashierName?: string;
  mode: SaleMode;
  partyId: string | null;
  partyName: string;
  phone: string;
  items: InvoiceItem[];
  cartDiscount: number;
  grandTotal: number;
  grossProfit: number;
  paymentMethod: PaymentMethod;
  status: InvoiceStatus;
  createdAt: number;
}

export interface ReturnItem {
  productId: string;
  sku: string;
  name?: string;
  qty: number;
  refundUnitPrice: number;
}

export interface ReturnRecord {
  id: string;
  creditNoteNo: string;
  originalInvoiceId: string;
  originalInvoiceNo: string;
  partyId: string | null;
  partyName: string;
  items: ReturnItem[];
  totalCreditNote: number;
  restockInventory: boolean;
  processedBy: string;
  createdAt: number;
}

export interface Debtor {
  id: string;
  name: string;
  contact: string;
  phone: string;
  city: string;
  creditLimit: number;
  balance: number;
  lastActivity: number;
}

export interface Creditor {
  id: string;
  name: string;
  contact: string;
  phone: string;
  city: string;
  creditLimit: number;
  balance: number;
  dueDate: string; // YYYY-MM-DD
}

export interface LedgerTransaction {
  id: string;
  partyType: PartyType;
  partyId: string;
  type: LedgerTxType;
  amount: number;
  balanceAfter: number;
  referenceNo: string;
  note: string;
  method?: string;
  createdAt: number;
}

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  recordedBy: string;
  createdAt: number;
}

export interface StockAdjustment {
  id: string;
  productId: string;
  sku: string;
  delta: number;
  reason: string;
  note: string;
  stockAfter: number;
  performedBy: string;
  createdAt: number;
}

export type ModuleKey =
  | 'dashboard'
  | 'pos'
  | 'inventory'
  | 'returns'
  | 'debtors'
  | 'creditors'
  | 'expenses'
  | 'reports'
  | 'users'
  | 'settings';

export type ActionKey =
  | 'priceOverride'
  | 'discounts'
  | 'creditBilling'
  | 'returns'
  | 'stockAdjust'
  | 'aiToggle';

export const MODULE_LABELS: Record<ModuleKey, string> = {
  dashboard: 'Live Dashboard',
  pos: 'POS Billing',
  inventory: 'Inventory & Barcodes',
  returns: 'Wholesale Returns',
  debtors: 'Debtors',
  creditors: 'Creditors',
  expenses: 'Shop Expenses',
  reports: 'Reports & P&L',
  users: 'Users & Roles',
  settings: 'System Settings'
};

export const ACTION_LABELS: Record<ActionKey, string> = {
  priceOverride: 'Allow wholesale/retail price overrides',
  discounts: 'Allow line & bill discounts',
  creditBilling: 'Allow credit billing to Debtors',
  returns: 'Allow wholesale returns & credit notes',
  stockAdjust: 'Allow manual stock adjustments',
  aiToggle: 'Allow toggling AI Features'
};

export const MODULE_KEYS = Object.keys(MODULE_LABELS) as ModuleKey[];
export const ACTION_KEYS = Object.keys(ACTION_LABELS) as ActionKey[];

export interface PermissionEntry {
  userId: string;
  displayName: string;
  email: string;
  roleTitle: string;
  role: Role;
  assignedCounter: string;
  active: boolean;
  modules: Record<ModuleKey, boolean>;
  actions: Record<ActionKey, boolean>;
  updatedAt: number;
}

export interface JoinRequest {
  userId: string;
  displayName: string;
  email: string;
  role: Role;
  requestedAt: number;
}

/** Complete tenant dataset under /{env}/{superUserId} */
export interface TenantData {
  settings: Settings;
  watches: Record<string, WatchItem>;
  invoices: Record<string, Invoice>;
  returns: Record<string, ReturnRecord>;
  debtors: Record<string, Debtor>;
  creditors: Record<string, Creditor>;
  ledgerTransactions: Record<string, LedgerTransaction>;
  expenses: Record<string, Expense>;
  stockAdjustments: Record<string, StockAdjustment>;
  permissions: Record<string, PermissionEntry>;
  joinRequests: Record<string, JoinRequest>;
}

export type TenantNode = keyof TenantData;
export const TENANT_NODES: TenantNode[] = [
  'settings',
  'watches',
  'invoices',
  'returns',
  'debtors',
  'creditors',
  'ledgerTransactions',
  'expenses',
  'stockAdjustments',
  'permissions',
  'joinRequests'
];

// ---------------------------------------------------------------------------
// POS client-side cart state
// ---------------------------------------------------------------------------
export interface CartLine {
  productId: string;
  qty: number;
  itemDiscount: number;
  unitPriceOverride?: number | null;
}

export interface HeldBill {
  id: string;
  label: string;
  mode: SaleMode;
  lines: CartLine[];
  cartDiscount: number;
  paymentMethod: PaymentMethod;
  debtorId: string | null;
  customerName: string;
  customerPhone: string;
}

