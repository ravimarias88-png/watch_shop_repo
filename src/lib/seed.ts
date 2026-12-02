// ============================================================================
// Capital Watch demo seed dataset (generated relative to "now" so dashboards,
// weekly charts and reports always have meaningful live-looking data).
// ============================================================================
import type {
  Creditor,
  Debtor,
  Expense,
  ExpenseCategory,
  Invoice,
  LedgerTransaction,
  PaymentMethod,
  PermissionEntry,
  Settings,
  TenantData,
  WatchItem
} from './types';
import { DEFAULT_COUNTERS } from './types';
import { buildPermissionEntry } from './permissions';
import { DAY_MS, pad, startOfDay, toDateKey } from './format';

export const DEMO_TENANT_ID = 'demo-rasheed';

export const WATCH_FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="100%" stop-color="#fef3c7"/></linearGradient></defs>
      <rect width="600" height="450" fill="url(#bg)"/>
      <circle cx="300" cy="215" r="88" fill="none" stroke="#d97706" stroke-width="5"/>
      <circle cx="300" cy="215" r="74" fill="#ffffff" stroke="#fcd34d" stroke-width="2"/>
      <line x1="300" y1="215" x2="300" y2="162" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
      <line x1="300" y1="215" x2="342" y2="215" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      <text x="300" y="345" font-family="sans-serif" font-size="16" font-weight="bold" fill="#b45309" text-anchor="middle" letter-spacing="3">CAPITAL WATCH</text>
    </svg>`
  );

export const DEFAULT_WATCH_IMAGE =
  'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=600&q=80';

export interface DemoPreset {
  id: 'owner' | 'c1' | 'c2' | 'c3';
  uid: string;
  label: string;
  displayName: string;
  email: string;
  pin: string;
  counter: string;
  roleTitle: string;
  role: 'Owner' | 'Cashier';
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'owner',
    uid: DEMO_TENANT_ID,
    label: 'Owner (Rasheed)',
    displayName: 'Rasheed',
    email: 'rasheed@capitalwatch.lk',
    pin: '771556949',
    counter: DEFAULT_COUNTERS[0],
    roleTitle: 'Owner & Managing Director',
    role: 'Owner'
  },
  {
    id: 'c1',
    uid: 'demo-c1',
    label: 'Cashier 01',
    displayName: 'Ahamed',
    email: 'counter1@capitalwatch.lk',
    pin: '1001',
    counter: DEFAULT_COUNTERS[0],
    roleTitle: 'Front Desk Retail Cashier (Ahamed)',
    role: 'Cashier'
  },
  {
    id: 'c2',
    uid: 'demo-c2',
    label: 'Cashier 02',
    displayName: 'Fazil',
    email: 'counter2@capitalwatch.lk',
    pin: '2002',
    counter: DEFAULT_COUNTERS[1],
    roleTitle: 'Wholesale Dealer Desk Cashier (Fazil)',
    role: 'Cashier'
  },
  {
    id: 'c3',
    uid: 'demo-c3',
    label: 'Cashier 03',
    displayName: 'Nuwan',
    email: 'counter3@capitalwatch.lk',
    pin: '3003',
    counter: DEFAULT_COUNTERS[2],
    roleTitle: 'Express Counter & Returns Cashier (Nuwan)',
    role: 'Cashier'
  }
];

const IMG = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=80`;

const BASE_WATCHES: Omit<WatchItem, 'updatedAt'>[] = [
  { id: 'w1', sku: 'CW-MN-101', barcode: '8901101', brand: 'Casio', model: "Men's Classic Stainless Chronograph", category: 'MEN', costPrice: 2450, wholesalePrice: 3500, retailPrice: 7500, stock: 48, lowStockThreshold: 12, warrantyMonths: 12, sold30d: 0, imageUrl: IMG('photo-1524592094714-0f0654e20314') },
  { id: 'w2', sku: 'CW-MN-102', barcode: '8901102', brand: 'Curren', model: 'Gold Mesh Minimalist Quartz', category: 'MEN', costPrice: 1500, wholesalePrice: 2200, retailPrice: 4800, stock: 6, lowStockThreshold: 10, warrantyMonths: 12, sold30d: 0, imageUrl: IMG('photo-1522312346375-d1a52e2b99b3') },
  { id: 'w3', sku: 'CW-SP-103', barcode: '8901103', brand: 'Naviforce', model: 'Diver Pro 200M Silicone Strap', category: 'MEN', costPrice: 2900, wholesalePrice: 4100, retailPrice: 8900, stock: 29, lowStockThreshold: 8, warrantyMonths: 12, sold30d: 0, imageUrl: IMG('photo-1547996160-81dfa63595aa') },
  { id: 'w4', sku: 'CW-WM-104', barcode: '8901104', brand: 'Citizen', model: 'Ladies Rose Gold Crystal Dial', category: 'WOMEN', costPrice: 3900, wholesalePrice: 5400, retailPrice: 11500, stock: 4, lowStockThreshold: 8, warrantyMonths: 24, sold30d: 0, imageUrl: IMG('photo-1539874754764-5a96559165b0') },
  { id: 'w5', sku: 'CW-MN-105', barcode: '8901105', brand: 'Seiko', model: 'Executive Leather Dress Watch', category: 'MEN', costPrice: 4950, wholesalePrice: 6800, retailPrice: 14200, stock: 19, lowStockThreshold: 6, warrantyMonths: 24, sold30d: 0, imageUrl: IMG('photo-1508685096489-7aacd43bd3b1') },
  { id: 'w6', sku: 'CW-SP-106', barcode: '8901106', brand: 'Skmei', model: 'Rugged Dual-Time Sport Digital', category: 'UNISEX', costPrice: 1250, wholesalePrice: 1850, retailPrice: 3900, stock: 54, lowStockThreshold: 15, warrantyMonths: 6, sold30d: 0, imageUrl: IMG('photo-1542496658-e33a6d0d50f6') },
  { id: 'w7', sku: 'CW-AU-107', barcode: '8901107', brand: 'Orient', model: 'Silver Automatic Open-Heart', category: 'MEN', costPrice: 7100, wholesalePrice: 9500, retailPrice: 19500, stock: 5, lowStockThreshold: 6, warrantyMonths: 24, sold30d: 0, imageUrl: IMG('photo-1614164185128-e4ec99c436d7') },
  { id: 'w8', sku: 'CW-SM-108', barcode: '8901108', brand: 'Haylou', model: 'AMOLED Smart Calling Watch', category: 'SMART', costPrice: 3250, wholesalePrice: 4600, retailPrice: 9800, stock: 36, lowStockThreshold: 10, warrantyMonths: 12, sold30d: 0, imageUrl: IMG('photo-1579586337278-3befd40fd17a') },
  { id: 'w9', sku: 'CW-AC-109', barcode: '8901109', brand: 'Capital', model: 'Genuine Leather Strap 20mm (Brown)', category: 'ACCESSORY', costPrice: 450, wholesalePrice: 650, retailPrice: 1200, stock: 120, lowStockThreshold: 25, warrantyMonths: 6, sold30d: 0, imageUrl: IMG('photo-1508685096489-7aacd43bd3b1') },
  { id: 'w10', sku: 'CW-WM-110', barcode: '8901110', brand: 'Casio', model: 'Ladies Vintage Gold Digital', category: 'WOMEN', costPrice: 2100, wholesalePrice: 2950, retailPrice: 6200, stock: 22, lowStockThreshold: 8, warrantyMonths: 12, sold30d: 0, imageUrl: IMG('photo-1522312346375-d1a52e2b99b3') }
];

const BASE_DEBTORS: Omit<Debtor, 'balance' | 'lastActivity'>[] = [
  { id: 'd1', name: 'Kandy Time Center', contact: 'Mr. Nimal', phone: '077 442 1902', city: 'Kandy', creditLimit: 350000 },
  { id: 'd2', name: 'Kurunegala Watch House', contact: 'Mr. Farook', phone: '075 312 8890', city: 'Kurunegala', creditLimit: 250000 },
  { id: 'd3', name: 'Jaffna Royal Timepieces', contact: 'Mr. Sutharsan', phone: '077 998 1120', city: 'Jaffna', creditLimit: 400000 },
  { id: 'd4', name: 'Matara City Gems & Watch', contact: 'Mr. Ruwan', phone: '071 223 4491', city: 'Matara', creditLimit: 150000 },
  { id: 'd5', name: 'Galle Fort Horology', contact: 'Mr. Imran', phone: '076 901 2245', city: 'Galle', creditLimit: 200000 }
];

const OPENING_DEBTOR_BALANCES: Record<string, number> = { d1: 95000, d2: 72000, d3: 110000, d4: 64500, d5: 30000 };

const WALK_IN_NAMES = [
  'Kasun Perera', 'Dilani Fernando', 'Mohamed Rizan', 'Tharindu Silva', 'Fathima Nusra',
  'Ashan Jayasuriya', 'Nadeesha Gunawardena', 'Walk-in Customer', 'Sajith Kumara', 'Ishara Madushani'
];

/** Deterministic PRNG so every reset produces the same demo shop. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDefaultSettings(overrides: Partial<Settings> = {}): Settings {
  return {
    shopName: 'Capital Watch',
    ownerName: 'Rasheed',
    contactNumber: '077 155 6949',
    address: 'No. 164, 2nd Cross Street, Pettah, Colombo',
    currency: 'LKR',
    warrantyFooter:
      'Official Watch Warranty: covers movement & battery defects from the date of purchase at Capital Watch, Pettah. Excludes glass, strap, water damage & physical abuse. Please retain this receipt.',
    aiFeaturesEnabled: true,
    counters: [...DEFAULT_COUNTERS],
    debtorCreditDays: 30,
    invoiceSeq: 1000,
    returnSeq: 100,
    updatedAt: Date.now(),
    ...overrides
  };
}

export function createDemoPermissions(ownerId: string, ownerName: string, ownerEmail: string, includeCashiers: boolean) {
  const perms: Record<string, PermissionEntry> = {};
  perms[ownerId] = buildPermissionEntry({
    userId: ownerId,
    displayName: ownerName,
    email: ownerEmail,
    role: 'Owner',
    roleTitle: 'Owner & Managing Director',
    assignedCounter: DEFAULT_COUNTERS[0]
  });
  if (includeCashiers) {
    const [, c1, c2, c3] = DEMO_PRESETS;
    perms[c1.uid] = buildPermissionEntry({
      userId: c1.uid, displayName: c1.displayName, email: c1.email, role: 'Cashier', roleTitle: c1.roleTitle,
      assignedCounter: c1.counter,
      modules: { pos: true, inventory: true, returns: false },
      actions: { discounts: true }
    });
    perms[c2.uid] = buildPermissionEntry({
      userId: c2.uid, displayName: c2.displayName, email: c2.email, role: 'Cashier', roleTitle: c2.roleTitle,
      assignedCounter: c2.counter,
      modules: { pos: true, inventory: true, returns: true, debtors: true },
      actions: { discounts: true, creditBilling: true, priceOverride: true }
    });
    perms[c3.uid] = buildPermissionEntry({
      userId: c3.uid, displayName: c3.displayName, email: c3.email, role: 'Cashier', roleTitle: c3.roleTitle,
      assignedCounter: c3.counter,
      modules: { pos: true, inventory: true, returns: true },
      actions: { discounts: true, returns: true }
    });
  }
  return perms;
}

/**
 * Generates a complete, internally-consistent tenant dataset:
 * 30 days of invoices across 3 counters, ledgers whose balances equal the sum
 * of their transactions, expenses and supplier payables.
 */
export function createSeedTenant(opts: {
  ownerId: string;
  ownerName?: string;
  ownerEmail?: string;
  shopName?: string;
  includeDemoCashiers?: boolean;
}): TenantData {
  const rand = mulberry32(164_2026);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const between = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1));
  const now = Date.now();
  const today0 = startOfDay(now);

  const watches: Record<string, WatchItem> = {};
  BASE_WATCHES.forEach((w) => (watches[w.id] = { ...w, updatedAt: now }));

  const debtors: Record<string, Debtor> = {};
  const ledgerTransactions: Record<string, LedgerTransaction> = {};
  let txCounter = 0;
  const addTx = (tx: Omit<LedgerTransaction, 'id'>) => {
    const id = `tx-seed-${pad(++txCounter, 4)}`;
    ledgerTransactions[id] = { id, ...tx };
  };

  BASE_DEBTORS.forEach((d) => {
    const opening = OPENING_DEBTOR_BALANCES[d.id] || 0;
    debtors[d.id] = { ...d, balance: opening, lastActivity: today0 - 31 * DAY_MS };
    addTx({
      partyType: 'DEBTOR', partyId: d.id, type: 'INVOICE_CREDIT', amount: opening, balanceAfter: opening,
      referenceNo: 'OPENING-B/F', note: 'Opening balance brought forward', createdAt: today0 - 31 * DAY_MS
    });
  });
  // Matara dealer intentionally left idle to demonstrate overdue alerts.
  const idleDealers = new Set(['d4']);

  const counters = [...DEFAULT_COUNTERS];
  const cashierFor: Record<string, { id: string; name: string }> = {
    [counters[0]]: { id: 'demo-c1', name: 'Ahamed' },
    [counters[1]]: { id: 'demo-c2', name: 'Fazil' },
    [counters[2]]: { id: 'demo-c3', name: 'Nuwan' }
  };

  const invoices: Record<string, Invoice> = {};
  let seq = 1000;
  const watchList = Object.values(watches);

  const makeInvoice = (createdAt: number, mode: 'RETAIL' | 'WHOLESALE', forced?: Partial<Invoice> & { lines?: Array<{ id: string; qty: number; discount: number }> }) => {
    const counter = forced?.counterId || (mode === 'WHOLESALE' ? (rand() < 0.75 ? counters[1] : counters[2]) : rand() < 0.7 ? counters[0] : counters[2]);
    const lines =
      forced?.lines ||
      Array.from({ length: mode === 'WHOLESALE' ? between(1, 3) : between(1, 2) }).map(() => {
        const w = pick(watchList);
        const qty = mode === 'WHOLESALE' ? between(4, 18) : 1;
        const unit = mode === 'WHOLESALE' ? w.wholesalePrice : w.retailPrice;
        const discount = rand() < 0.4 ? Math.round((unit * qty * between(1, 5)) / 100 / 50) * 50 : 0;
        return { id: w.id, qty, discount };
      });
    const merged = new Map<string, { id: string; qty: number; discount: number }>();
    lines.forEach((l) => {
      const ex = merged.get(l.id);
      if (ex) { ex.qty += l.qty; ex.discount += l.discount; } else merged.set(l.id, { ...l });
    });
    const items = [...merged.values()].map((l) => {
      const w = watches[l.id];
      return {
        productId: w.id, sku: w.sku, name: `${w.brand} ${w.model}`, qty: l.qty,
        unitPrice: mode === 'WHOLESALE' ? w.wholesalePrice : w.retailPrice,
        costPriceSnapshot: w.costPrice, discount: l.discount, warrantyMonths: w.warrantyMonths
      };
    });
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty - i.discount, 0);
    const cartDiscount = forced?.cartDiscount ?? 0;
    const grandTotal = Math.max(0, subtotal - cartDiscount);
    const cost = items.reduce((s, i) => s + i.costPriceSnapshot * i.qty, 0);

    let partyId: string | null = null;
    let partyName = '';
    let phone = 'N/A';
    let paymentMethod: PaymentMethod;
    if (mode === 'WHOLESALE') {
      const pool = BASE_DEBTORS.filter((d) => !idleDealers.has(d.id) || createdAt < today0 - 24 * DAY_MS);
      const dealer = forced?.partyId ? debtors[forced.partyId] : debtors[pick(pool).id];
      partyId = dealer.id;
      partyName = `${dealer.name} (${dealer.contact})`;
      phone = dealer.phone;
      const wantsCredit = forced?.paymentMethod ? forced.paymentMethod === 'CREDIT' : rand() < 0.55;
      if (wantsCredit && dealer.balance + grandTotal <= dealer.creditLimit * 0.92) {
        paymentMethod = 'CREDIT';
      } else {
        paymentMethod = forced?.paymentMethod && forced.paymentMethod !== 'CREDIT' ? forced.paymentMethod : rand() < 0.6 ? 'BANK_TRANSFER' : 'CASH';
      }
    } else {
      const name = forced?.partyName || pick(WALK_IN_NAMES);
      partyName = name === 'Walk-in Customer' ? name : `${name} (Walk-in)`;
      phone = forced?.phone || `07${between(0, 8)} ${between(100, 999)} ${between(1000, 9999)}`;
      paymentMethod = forced?.paymentMethod || (rand() < 0.65 ? 'CASH' : 'CARD');
    }

    seq += 1;
    const id = `inv-${seq}`;
    const cashier = cashierFor[counter];
    const invoice: Invoice = {
      id,
      invoiceNo: `CW-${new Date(createdAt).getFullYear()}-${seq}`,
      date: new Date(createdAt).toISOString(),
      counterId: counter,
      cashierId: cashier.id,
      cashierName: cashier.name,
      mode,
      partyId,
      partyName,
      phone,
      items,
      cartDiscount,
      grandTotal,
      grossProfit: grandTotal - cost,
      paymentMethod,
      status: 'COMPLETED',
      createdAt
    };
    invoices[id] = invoice;

    if (paymentMethod === 'CREDIT' && partyId) {
      const d = debtors[partyId];
      d.balance += grandTotal;
      d.lastActivity = createdAt;
      addTx({ partyType: 'DEBTOR', partyId, type: 'INVOICE_CREDIT', amount: grandTotal, balanceAfter: d.balance, referenceNo: invoice.invoiceNo, note: 'Credit wholesale invoice', createdAt });
    } else if (partyId) {
      debtors[partyId].lastActivity = createdAt;
    }
    return invoice;
  };

  // --- 29 days of history ---
  for (let day = 29; day >= 1; day--) {
    const dayStart = today0 - day * DAY_MS;
    const weekday = new Date(dayStart).getDay();
    const busy = weekday === 6 || weekday === 5 ? 1.5 : weekday === 0 ? 0.6 : 1;
    const wsCount = Math.round(between(2, 4) * busy);
    const rtCount = Math.round(between(3, 6) * busy);
    const times = Array.from({ length: wsCount + rtCount })
      .map(() => dayStart + between(9 * 60, 19 * 60) * 60_000)
      .sort((a, b) => a - b);
    const modes = [...Array(wsCount).fill('WHOLESALE'), ...Array(rtCount).fill('RETAIL')].sort(() => rand() - 0.5) as Array<'RETAIL' | 'WHOLESALE'>;
    times.forEach((t, i) => makeInvoice(t, modes[i]));

    // Weekly dealer settlements (Mondays)
    if (weekday === 1) {
      Object.values(debtors).forEach((d) => {
        if (idleDealers.has(d.id) || d.balance <= 0) return;
        const amount = Math.round((d.balance * between(25, 45)) / 100 / 500) * 500;
        if (amount <= 0) return;
        d.balance -= amount;
        const createdAt = dayStart + 16 * 3_600_000;
        d.lastActivity = createdAt;
        addTx({ partyType: 'DEBTOR', partyId: d.id, type: 'SETTLEMENT', amount, balanceAfter: d.balance, referenceNo: `RCPT-${toDateKey(createdAt).replace(/-/g, '')}-${d.id.toUpperCase()}`, note: 'Bank deposit settlement', method: 'BANK_TRANSFER', createdAt });
      });
    }
  }

  // --- Today's showcase invoices (from the reference design) ---
  const todayAt = (minsAgo: number) => Math.max(today0 + 60_000 * (minsAgo % 7 + 1), now - minsAgo * 60_000);
  makeInvoice(todayAt(185), 'WHOLESALE', { counterId: counters[2], partyId: 'd5', paymentMethod: 'BANK_TRANSFER', lines: [{ id: 'w2', qty: 20, discount: 2000 }] });
  makeInvoice(todayAt(95), 'RETAIL', { counterId: counters[0], partyName: 'Kasun Perera', phone: '071 889 3310', paymentMethod: 'CASH', lines: [{ id: 'w1', qty: 1, discount: 500 }] });
  makeInvoice(todayAt(20), 'WHOLESALE', { counterId: counters[1], partyId: 'd1', paymentMethod: 'CREDIT', lines: [{ id: 'w1', qty: 15, discount: 1500 }, { id: 'w8', qty: 10, discount: 1000 }] });

  // sold30d derived from generated history
  Object.values(invoices).forEach((inv) => {
    if (inv.createdAt >= today0 - 30 * DAY_MS) inv.items.forEach((it) => (watches[it.productId].sold30d += it.qty));
  });

  // --- Creditors (watch importers & suppliers) ---
  const creditors: Record<string, Creditor> = {
    c1: { id: 'c1', name: 'Shenzhen Horology Exports Ltd', contact: 'David Chen', phone: '+86 138 2290 1102', city: 'Shenzhen / Air Cargo', creditLimit: 1000000, balance: 0, dueDate: toDateKey(today0 + 5 * DAY_MS) },
    c2: { id: 'c2', name: 'Colombo Sea-Street Watch Imports', contact: 'Mr. Rizwan', phone: '077 771 2309', city: 'Colombo 11', creditLimit: 500000, balance: 0, dueDate: toDateKey(today0 + 8 * DAY_MS) },
    c3: { id: 'c3', name: 'Lanka Strap & Battery Distributors', contact: 'Mr. Bandara', phone: '071 554 9087', city: 'Pettah', creditLimit: 150000, balance: 0, dueDate: toDateKey(today0 + 13 * DAY_MS) }
  };
  const supplierFlows: Array<[string, number, number, number]> = [
    // creditorId, opening, bill, payment
    ['c1', 220000, 160000, 100000],
    ['c2', 120000, 80000, 50000],
    ['c3', 22000, 18500, 6000]
  ];
  supplierFlows.forEach(([cid, opening, bill, payment]) => {
    const c = creditors[cid];
    c.balance = opening;
    addTx({ partyType: 'CREDITOR', partyId: cid, type: 'SUPPLIER_BILL', amount: opening, balanceAfter: c.balance, referenceNo: 'OPENING-B/F', note: 'Opening payable brought forward', createdAt: today0 - 31 * DAY_MS });
    c.balance += bill;
    addTx({ partyType: 'CREDITOR', partyId: cid, type: 'SUPPLIER_BILL', amount: bill, balanceAfter: c.balance, referenceNo: `PB-${cid.toUpperCase()}-0${between(10, 99)}`, note: 'Stock purchase bill', createdAt: today0 - between(10, 18) * DAY_MS });
    c.balance -= payment;
    addTx({ partyType: 'CREDITOR', partyId: cid, type: 'SETTLEMENT', amount: payment, balanceAfter: c.balance, referenceNo: `PAY-${cid.toUpperCase()}-0${between(10, 99)}`, note: 'Supplier payment', method: 'BANK_TRANSFER', createdAt: today0 - between(2, 8) * DAY_MS });
  });

  // --- Expenses ---
  const expenses: Record<string, Expense> = {};
  let expCounter = 0;
  const addExpense = (title: string, category: ExpenseCategory, amount: number, ts: number) => {
    const id = `exp-seed-${pad(++expCounter, 3)}`;
    expenses[id] = { id, title, category, amount, date: toDateKey(ts), recordedBy: 'Rasheed', createdAt: ts };
  };
  const recurring: Array<[string, ExpenseCategory, number, number]> = [
    ['Staff Lunch & Tea (3 Cashiers + Helper)', 'Staff Welfare & Batta', 3800, 4600],
    ['PromptXP Courier — Wholesale Parcels', 'Logistics & Courier', 2400, 5200],
    ['Thermal Receipt Rolls & Barcode Stickers', 'Packaging & Thermal Rolls', 1800, 3200],
    ['Shop Cleaning & Glass Polish', 'Shop Maintenance', 900, 2200]
  ];
  for (let day = 29; day >= 1; day--) {
    const ts = today0 - day * DAY_MS + 13 * 3_600_000;
    const [t0, c0, a0, b0] = recurring[0];
    addExpense(t0, c0, between(a0, b0), ts);
    if (rand() < 0.6) { const [t, c, a, b] = recurring[1]; addExpense(t, c, between(a, b), ts + 3_600_000); }
    if (rand() < 0.2) { const [t, c, a, b] = recurring[2]; addExpense(t, c, between(a, b), ts + 7_200_000); }
    if (rand() < 0.15) { const [t, c, a, b] = recurring[3]; addExpense(t, c, between(a, b), ts + 9_000_000); }
    if (day === 15) addExpense('Pettah Shop Rent — Monthly', 'Utilities & Rent', 85000, ts);
  }
  const t0 = Math.max(today0 + 60_000, now - 4 * 3_600_000);
  addExpense('Pettah Shop Electricity & AC Bill', 'Utilities & Rent', 18500, t0);
  addExpense('Staff Lunch & Tea (3 Cashiers + Helper)', 'Staff Welfare & Batta', 4200, Math.max(today0 + 120_000, now - 3 * 3_600_000));
  addExpense('PromptXP Courier — Kandy & Galle Wholesale Parcels', 'Logistics & Courier', 3800, Math.max(today0 + 180_000, now - 2 * 3_600_000));

  const ownerName = opts.ownerName || 'Rasheed';
  return {
    settings: createDefaultSettings({ invoiceSeq: seq, shopName: opts.shopName || 'Capital Watch', ownerName }),
    watches,
    invoices,
    returns: {},
    debtors,
    creditors,
    ledgerTransactions,
    expenses,
    stockAdjustments: {},
    permissions: createDemoPermissions(opts.ownerId, ownerName, opts.ownerEmail || 'rasheed@capitalwatch.lk', opts.includeDemoCashiers ?? true),
    joinRequests: {}
  };
}

/** Empty tenant for a brand-new (non-demo) shop owner. */
export function createEmptyTenant(opts: { ownerId: string; ownerName: string; ownerEmail: string; shopName: string }): TenantData {
  return {
    settings: createDefaultSettings({ shopName: opts.shopName, ownerName: opts.ownerName }),
    watches: {},
    invoices: {},
    returns: {},
    debtors: {},
    creditors: {},
    ledgerTransactions: {},
    expenses: {},
    stockAdjustments: {},
    permissions: createDemoPermissions(opts.ownerId, opts.ownerName, opts.ownerEmail, false),
    joinRequests: {}
  };
}

