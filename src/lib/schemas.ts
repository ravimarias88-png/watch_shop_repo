// ============================================================================
// Zod validation schemas for every mutation payload.
// ============================================================================
import { z } from 'zod';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, TENANT_NODES, WATCH_CATEGORIES } from './types';

const money = z.coerce.number({ invalid_type_error: 'Must be a number' });
const positiveMoney = money.positive('Must be greater than 0');
const nonNegInt = z.coerce.number().int('Must be a whole number').min(0, 'Cannot be negative');

export const skuRegex = /^[A-Z0-9][A-Z0-9-]{2,24}$/;
export const barcodeRegex = /^[0-9A-Za-z]{4,20}$/;

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------
export const watchCreateSchema = z
  .object({
    brand: z.string().trim().min(1, 'Brand is required').max(40),
    model: z.string().trim().min(2, 'Model name is required').max(80),
    category: z.enum(WATCH_CATEGORIES as [string, ...string[]]),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === '' || skuRegex.test(v), 'SKU: 3–25 chars, A–Z, 0–9 and dashes')
      .optional()
      .default(''),
    barcode: z
      .string()
      .trim()
      .refine((v) => v === '' || barcodeRegex.test(v), 'Barcode: 4–20 alphanumeric chars')
      .optional()
      .default(''),
    costPrice: positiveMoney,
    wholesalePrice: positiveMoney,
    retailPrice: positiveMoney,
    stock: nonNegInt,
    lowStockThreshold: nonNegInt,
    warrantyMonths: z.coerce.number().int().min(0).max(60),
    imageUrl: z.string().trim().optional().default('')
  })
  .refine((v) => v.wholesalePrice >= v.costPrice, {
    message: 'Wholesale price should not be below cost price',
    path: ['wholesalePrice']
  })
  .refine((v) => v.retailPrice >= v.wholesalePrice, {
    message: 'Retail price should not be below wholesale price',
    path: ['retailPrice']
  });
export type WatchCreateInput = z.infer<typeof watchCreateSchema>;

export const stockAdjustmentSchema = z.object({
  productId: z.string().min(1),
  delta: z.coerce.number().int().refine((n) => n !== 0, 'Adjustment cannot be zero'),
  reason: z.string().trim().min(2, 'Select a reason'),
  note: z.string().trim().min(3, 'A reason note is mandatory for audit').max(200)
});
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;

// ---------------------------------------------------------------------------
// POS checkout
// ---------------------------------------------------------------------------
export const checkoutLineSchema = z.object({
  productId: z.string().min(1),
  qty: z.number().int().positive('Quantity must be at least 1'),
  unitPrice: z.number().nonnegative(),
  discount: z.number().nonnegative('Line discount cannot be negative')
});

export const checkoutSchema = z
  .object({
    mode: z.enum(['RETAIL', 'WHOLESALE']),
    counterId: z.string().min(1),
    lines: z.array(checkoutLineSchema).min(1, 'Cart is empty'),
    cartDiscount: z.number().nonnegative('Bill discount cannot be negative'),
    paymentMethod: z.enum(PAYMENT_METHODS as [string, ...string[]]),
    debtorId: z.string().nullable(),
    customerName: z.string().trim().max(80),
    customerPhone: z.string().trim().max(20)
  })
  .refine((v) => v.mode === 'RETAIL' || !!v.debtorId, {
    message: 'Select a wholesale dealer for wholesale bills',
    path: ['debtorId']
  })
  .refine((v) => v.paymentMethod !== 'CREDIT' || !!v.debtorId, {
    message: 'Debtor Credit requires a registered dealer',
    path: ['paymentMethod']
  });
export type CheckoutInput = z.infer<typeof checkoutSchema>;

// ---------------------------------------------------------------------------
// Returns / credit notes
// ---------------------------------------------------------------------------
export const returnSchema = z.object({
  invoiceId: z.string().min(1, 'Select an invoice'),
  quantities: z.record(z.string(), z.number().int().min(0)),
  restockInventory: z.boolean()
});
export type ReturnInput = z.infer<typeof returnSchema>;

// ---------------------------------------------------------------------------
// Ledgers
// ---------------------------------------------------------------------------
export const settlementSchema = z.object({
  partyType: z.enum(['DEBTOR', 'CREDITOR']),
  partyId: z.string().min(1),
  amount: positiveMoney,
  method: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'CARD']),
  referenceNo: z.string().trim().max(40).optional().default(''),
  note: z.string().trim().max(200).optional().default('')
});
export type SettlementInput = z.infer<typeof settlementSchema>;

export const partySchema = z.object({
  name: z.string().trim().min(2, 'Business name is required').max(80),
  contact: z.string().trim().min(2, 'Contact person is required').max(60),
  phone: z.string().trim().min(7, 'Valid phone required').max(24),
  city: z.string().trim().min(2, 'City / location required').max(60),
  creditLimit: z.coerce.number().min(0, 'Cannot be negative'),
  dueDate: z.string().optional()
});
export type PartyInput = z.infer<typeof partySchema>;

export const supplierBillSchema = z.object({
  creditorId: z.string().min(1, 'Select a supplier'),
  referenceNo: z.string().trim().min(2, 'Supplier bill number is required').max(40),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a due date'),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int().positive('Qty must be at least 1'),
        unitCost: positiveMoney
      })
    )
    .min(1, 'Add at least one watch line')
});
export type SupplierBillInput = z.infer<typeof supplierBillSchema>;

// ---------------------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------------------
export const expenseSchema = z.object({
  title: z.string().trim().min(3, 'Description is required').max(120),
  category: z.enum(EXPENSE_CATEGORIES as [string, ...string[]]),
  amount: positiveMoney,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid date')
});
export type ExpenseInput = z.infer<typeof expenseSchema>;

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
export const settingsSchema = z.object({
  shopName: z.string().trim().min(2).max(60),
  ownerName: z.string().trim().min(2).max(60),
  contactNumber: z.string().trim().min(7).max(24),
  address: z.string().trim().min(5).max(160),
  warrantyFooter: z.string().trim().min(10).max(500),
  debtorCreditDays: z.coerce.number().int().min(1).max(180)
});
export type SettingsInput = z.infer<typeof settingsSchema>;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export const registerSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Display name is required'),
    email: z.string().trim().email('Valid email required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    env: z.enum(['Live', 'Test']),
    role: z.enum(['Owner', 'Manager', 'Cashier']),
    tenantName: z.string().trim().optional().default(''),
    tenantId: z.string().trim().optional().default('')
  })
  .refine((v) => v.role !== 'Owner' || v.tenantName.length >= 2, {
    message: 'Shop / tenant name is required for owners',
    path: ['tenantName']
  })
  .refine((v) => v.role === 'Owner' || v.tenantId.length >= 3, {
    message: "Enter your owner's Tenant ID",
    path: ['tenantId']
  });
export type RegisterInput = z.infer<typeof registerSchema>;

// ---------------------------------------------------------------------------
// JSON backup import
// ---------------------------------------------------------------------------
const recordOf = z.record(z.string(), z.any());
export const backupSchema = z.object({
  app: z.literal('capital-watch'),
  version: z.number(),
  exportedAt: z.number(),
  env: z.enum(['Live', 'Test']),
  superUserId: z.string(),
  data: z
    .object({
      settings: z
        .object({
          shopName: z.string(),
          ownerName: z.string(),
          contactNumber: z.string(),
          address: z.string(),
          currency: z.literal('LKR'),
          aiFeaturesEnabled: z.boolean(),
          counters: z.array(z.string()).min(1)
        })
        .passthrough(),
      watches: recordOf.optional().default({}),
      invoices: recordOf.optional().default({}),
      returns: recordOf.optional().default({}),
      debtors: recordOf.optional().default({}),
      creditors: recordOf.optional().default({}),
      ledgerTransactions: recordOf.optional().default({}),
      expenses: recordOf.optional().default({}),
      stockAdjustments: recordOf.optional().default({}),
      permissions: recordOf.optional().default({}),
      joinRequests: recordOf.optional().default({})
    })
    .refine((d) => Object.keys(d).every((k) => (TENANT_NODES as string[]).includes(k)), 'Unknown node in backup')
});
export type BackupFile = z.infer<typeof backupSchema>;

/** Flatten Zod errors into a single readable message for toasts. */
export const zodMessage = (err: z.ZodError) => err.issues.map((i) => i.message).join(' • ');

