// ============================================================================
// Capital Watch — pure report engine.
// Takes the raw tenant lists + filters and returns, for each of the 8 report
// views, KPI numbers and one or more `ReportTable`s. The SAME tables drive the
// on-screen rendering, CSV export and PDF export.
// No React, no side effects — safe to unit test and to memoise.
// ============================================================================
import type {
  Creditor,
  Debtor,
  Expense,
  Invoice,
  InvoiceItem,
  PaymentMethod,
  PermissionEntry,
  ReturnRecord,
  SaleMode,
  Settings,
  WatchItem
} from '@/lib/types';
import { PAYMENT_LABELS, PAYMENT_METHODS } from '@/lib/types';
import { DAY_MS, endOfDay, startOfDay, toDateKey } from '@/lib/format';
import { isLowStock } from '@/lib/pricing';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------
export type Period = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
export type ModeFilter = 'ALL' | SaleMode;

export interface ReportFilters {
  /** YYYY-MM-DD (inclusive) */
  from: string;
  /** YYYY-MM-DD (inclusive) */
  to: string;
  mode: ModeFilter;
  /** 'ALL' or a counter name from settings.counters */
  counter: string;
}

export type CellKind = 'text' | 'money' | 'int' | 'pct' | 'dec';
export type Cell = string | number;

export interface ReportTable {
  title: string;
  subtitle?: string;
  columns: string[];
  rows: Cell[][];
  totals?: Cell[];
  /** Optional per-column formatting hint (defaults: text for strings, int for numbers). */
  kinds?: CellKind[];
  /** Optional column index rendered with an inline proportional bar on screen. */
  barColumn?: number;
  /** Optional per-row tone (e.g. highlight overdue / out-of-stock rows). */
  rowTones?: Array<RowTone | null>;
  emptyHint?: string;
}

export type RowTone = 'rose' | 'amber' | 'emerald';

export interface Kpi {
  label: string;
  value: number;
  format: 'money' | 'int' | 'pct' | 'dec';
  tone?: 'slate' | 'emerald' | 'amber' | 'rose';
  hint?: string;
}

export type ReportKey = 'pnl' | 'fast' | 'stock' | 'counters' | 'payments' | 'brands' | 'aging' | 'returns';

export interface ReportView {
  key: ReportKey;
  label: string;
  description: string;
  kpis: Kpi[];
  tables: ReportTable[];
}

export interface DailyPoint {
  date: string;
  revenue: number;
  expenses: number;
  netProfit: number;
}

export interface ShareSlice {
  label: string;
  value: number;
  pct: number;
}

export interface ReportBundle {
  range: { from: string; to: string; fromTs: number; toTs: number; days: number };
  filterLabel: string;
  counts: { invoices: number; returns: number; expenses: number };
  views: Record<ReportKey, ReportView>;
  daily: DailyPoint[];
  paymentShares: ShareSlice[];
  revenueMix: ShareSlice[];
}

export interface EngineInput {
  invoices: Invoice[];
  returns: ReturnRecord[];
  expenses: Expense[];
  watches: WatchItem[];
  debtors: Debtor[];
  creditors: Creditor[];
  permissions: PermissionEntry[];
  settings: Settings;
  filters: ReportFilters;
  now?: number;
}

export const REPORT_TABS: Array<{ key: ReportKey; label: string; short: string }> = [
  { key: 'pnl', label: 'Profit & Loss Summary', short: 'P&L Summary' },
  { key: 'fast', label: 'Fast-Moving & Top-Selling Watches', short: 'Top Sellers' },
  { key: 'stock', label: 'Low Stock & Dead Stock', short: 'Low / Dead Stock' },
  { key: 'counters', label: '3-Cashier Counter Performance', short: 'Counters' },
  { key: 'payments', label: 'Payment Method Breakdown', short: 'Payments' },
  { key: 'brands', label: 'Brand Performance & Stock Valuation', short: 'Brands & Valuation' },
  { key: 'aging', label: 'Debtors & Creditors Aging', short: 'Aging' },
  { key: 'returns', label: 'Wholesale Returns & Credit Notes Audit', short: 'Returns Audit' }
];

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function presetRange(period: Exclude<Period, 'CUSTOM'>, now = Date.now()): { from: string; to: string } {
  const to = toDateKey(now);
  const back = period === 'DAILY' ? 0 : period === 'WEEKLY' ? 6 : 29;
  const fromDate = new Date(startOfDay(now));
  fromDate.setDate(fromDate.getDate() - back);
  return { from: toDateKey(fromDate), to };
}

function dayKeysBetween(fromTs: number, toTs: number): string[] {
  const keys: string[] = [];
  const d = new Date(startOfDay(fromTs));
  let guard = 0;
  while (d.getTime() <= toTs && guard < 1000) {
    keys.push(toDateKey(d));
    d.setDate(d.getDate() + 1);
    guard++;
  }
  return keys;
}

// ---------------------------------------------------------------------------
// Number helpers
// ---------------------------------------------------------------------------
const r2 = (n: number) => Math.round(n * 100) / 100;
const r0 = (n: number) => Math.round(n);
const pct = (part: number, whole: number) => (whole > 0 ? r2((part / whole) * 100) : 0);
const sum = <T>(arr: T[], f: (x: T) => number) => arr.reduce((s, x) => s + f(x), 0);

function invoiceSubtotal(inv: Invoice) {
  return sum(inv.items, (i) => i.unitPrice * i.qty - i.discount);
}

/** Net revenue allocated to a line (line discount + pro-rated bill discount). */
function lineRevenue(inv: Invoice, item: InvoiceItem, subtotal: number) {
  const lineNet = item.unitPrice * item.qty - item.discount;
  const factor = subtotal > 0 ? 1 - (inv.cartDiscount || 0) / subtotal : 1;
  return Math.max(0, lineNet * factor);
}

function returnUnitCost(r: ReturnRecord, productId: string, invoicesById: Map<string, Invoice>, watchesById: Map<string, WatchItem>) {
  const inv = invoicesById.get(r.originalInvoiceId);
  const line = inv?.items.find((i) => i.productId === productId);
  if (line) return line.costPriceSnapshot;
  return watchesById.get(productId)?.costPrice ?? 0;
}

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------
export interface FilteredData {
  invoices: Invoice[];
  returns: ReturnRecord[];
  expenses: Expense[];
  fromTs: number;
  toTs: number;
  days: number;
}

export function applyFilters(input: EngineInput, invoicesById: Map<string, Invoice>): FilteredData {
  const { filters } = input;
  let from = filters.from;
  let to = filters.to;
  if (from > to) [from, to] = [to, from];
  const fromTs = startOfDay(parseDateKey(from));
  const toTs = endOfDay(parseDateKey(to));
  const days = Math.max(1, Math.round((startOfDay(toTs) - fromTs) / DAY_MS) + 1);

  const matchInvoice = (inv: Invoice) =>
    (filters.mode === 'ALL' || inv.mode === filters.mode) && (filters.counter === 'ALL' || inv.counterId === filters.counter);

  const invoices = input.invoices.filter((inv) => inv.createdAt >= fromTs && inv.createdAt <= toTs && matchInvoice(inv));
  const filtersActive = filters.mode !== 'ALL' || filters.counter !== 'ALL';
  const returns = input.returns.filter((r) => {
    if (r.createdAt < fromTs || r.createdAt > toTs) return false;
    const orig = invoicesById.get(r.originalInvoiceId);
    if (!orig) return !filtersActive;
    return matchInvoice(orig);
  });
  const expenses = input.expenses.filter((e) => e.date >= from && e.date <= to);
  return { invoices, returns, expenses, fromTs, toTs, days };
}

// ---------------------------------------------------------------------------
// Product aggregation (shared by fast-movers, stock & brand views)
// ---------------------------------------------------------------------------
interface ProductAgg {
  productId: string;
  sku: string;
  name: string;
  brand: string;
  unitsSold: number;
  unitsReturned: number;
  revenue: number;
  credited: number;
  cost: number;
  restockedCost: number;
}

function aggregateProducts(f: FilteredData, invoicesById: Map<string, Invoice>, watchesById: Map<string, WatchItem>) {
  const map = new Map<string, ProductAgg>();
  const get = (productId: string, sku: string, name: string) => {
    let a = map.get(productId);
    if (!a) {
      const w = watchesById.get(productId);
      a = {
        productId,
        sku: w?.sku || sku,
        name: w ? `${w.brand} ${w.model}` : name,
        brand: w?.brand || name.split(' ')[0] || '—',
        unitsSold: 0,
        unitsReturned: 0,
        revenue: 0,
        credited: 0,
        cost: 0,
        restockedCost: 0
      };
      map.set(productId, a);
    }
    return a;
  };
  for (const inv of f.invoices) {
    const sub = invoiceSubtotal(inv);
    for (const it of inv.items) {
      const a = get(it.productId, it.sku, it.name);
      a.unitsSold += it.qty;
      a.revenue += lineRevenue(inv, it, sub);
      a.cost += it.costPriceSnapshot * it.qty;
    }
  }
  for (const r of f.returns) {
    for (const it of r.items) {
      const a = get(it.productId, it.sku, it.name || it.sku);
      a.unitsReturned += it.qty;
      a.credited += it.refundUnitPrice * it.qty;
      if (r.restockInventory) a.restockedCost += returnUnitCost(r, it.productId, invoicesById, watchesById) * it.qty;
    }
  }
  return map;
}

const netUnits = (a?: ProductAgg) => (a ? Math.max(0, a.unitsSold - a.unitsReturned) : 0);
const netRevenue = (a?: ProductAgg) => (a ? a.revenue - a.credited : 0);
const netCost = (a?: ProductAgg) => (a ? a.cost - a.restockedCost : 0);

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------
export function buildReports(input: EngineInput): ReportBundle {
  const now = input.now ?? Date.now();
  const invoicesById = new Map(input.invoices.map((i) => [i.id, i]));
  const watchesById = new Map(input.watches.map((w) => [w.id, w]));
  const f = applyFilters(input, invoicesById);
  const products = aggregateProducts(f, invoicesById, watchesById);
  const from = toDateKey(f.fromTs);
  const to = toDateKey(f.toTs);

  const filterLabel = [
    `${from} → ${to} (${f.days} day${f.days === 1 ? '' : 's'})`,
    input.filters.mode === 'ALL' ? 'All sale modes' : input.filters.mode === 'WHOLESALE' ? 'Wholesale only' : 'Retail only',
    input.filters.counter === 'ALL' ? 'All counters' : input.filters.counter
  ].join(' • ');

  const pnl = buildPnl(f, invoicesById, watchesById);
  const views: Record<ReportKey, ReportView> = {
    pnl: pnl.view,
    fast: buildFastMovers(f, products, watchesById),
    stock: buildStock(input, f, products, now),
    counters: buildCounters(input, f),
    payments: buildPayments(input, f),
    brands: buildBrands(input, products),
    aging: buildAging(input, now),
    returns: buildReturns(f, invoicesById, watchesById, pnl.grossSales)
  };

  const payTotals = PAYMENT_METHODS.map((m) => ({ m, v: sum(f.invoices.filter((i) => i.paymentMethod === m), (i) => i.grandTotal) }));
  const payAll = sum(payTotals, (p) => p.v);
  const paymentShares = payTotals.map((p) => ({ label: PAYMENT_LABELS[p.m], value: r0(p.v), pct: pct(p.v, payAll) }));
  const revenueMix: ShareSlice[] = [
    { label: 'Wholesale', value: r0(pnl.wholesale), pct: pct(pnl.wholesale, pnl.grossSales) },
    { label: 'Retail', value: r0(pnl.retail), pct: pct(pnl.retail, pnl.grossSales) }
  ];

  return {
    range: { from, to, fromTs: f.fromTs, toTs: f.toTs, days: f.days },
    filterLabel,
    counts: { invoices: f.invoices.length, returns: f.returns.length, expenses: f.expenses.length },
    views,
    daily: pnl.daily,
    paymentShares,
    revenueMix
  };
}

// ---------------------------------------------------------------------------
// 1) Profit & Loss
// ---------------------------------------------------------------------------
function buildPnl(f: FilteredData, invoicesById: Map<string, Invoice>, watchesById: Map<string, WatchItem>) {
  const days = dayKeysBetween(f.fromTs, f.toTs);
  type Day = { bills: number; wholesale: number; retail: number; returns: number; cogs: number; restocked: number; expenses: number };
  const byDay = new Map<string, Day>(days.map((d) => [d, { bills: 0, wholesale: 0, retail: 0, returns: 0, cogs: 0, restocked: 0, expenses: 0 }]));
  const dayOf = (k: string) => {
    let d = byDay.get(k);
    if (!d) {
      d = { bills: 0, wholesale: 0, retail: 0, returns: 0, cogs: 0, restocked: 0, expenses: 0 };
      byDay.set(k, d);
    }
    return d;
  };

  for (const inv of f.invoices) {
    const d = dayOf(toDateKey(inv.createdAt));
    d.bills += 1;
    if (inv.mode === 'WHOLESALE') d.wholesale += inv.grandTotal;
    else d.retail += inv.grandTotal;
    d.cogs += sum(inv.items, (i) => i.costPriceSnapshot * i.qty);
  }
  for (const r of f.returns) {
    const d = dayOf(toDateKey(r.createdAt));
    d.returns += r.totalCreditNote;
    if (r.restockInventory) d.restocked += sum(r.items, (it) => returnUnitCost(r, it.productId, invoicesById, watchesById) * it.qty);
  }
  for (const e of f.expenses) dayOf(e.date).expenses += e.amount;

  const keys = [...byDay.keys()].sort();
  const rows: Cell[][] = [];
  const daily: DailyPoint[] = [];
  const tones: Array<RowTone | null> = [];
  const T = { bills: 0, wholesale: 0, retail: 0, returns: 0, net: 0, cogs: 0, gp: 0, exp: 0, np: 0 };
  for (const k of keys) {
    const d = byDay.get(k)!;
    const net = d.wholesale + d.retail - d.returns;
    const cogs = d.cogs - d.restocked;
    const gp = net - cogs;
    const np = gp - d.expenses;
    rows.push([k, d.bills, r0(d.wholesale), r0(d.retail), r0(d.returns), r0(net), r0(cogs), r0(gp), r0(d.expenses), r0(np)]);
    tones.push(np < 0 ? 'rose' : null);
    daily.push({ date: k, revenue: r0(net), expenses: r0(d.expenses), netProfit: r0(np) });
    T.bills += d.bills;
    T.wholesale += d.wholesale;
    T.retail += d.retail;
    T.returns += d.returns;
    T.net += net;
    T.cogs += cogs;
    T.gp += gp;
    T.exp += d.expenses;
    T.np += np;
  }

  const grossSales = T.wholesale + T.retail;
  const margin = pct(T.np, T.net);
  const grossMargin = pct(T.gp, T.net);

  // Expenses by category
  const cat = new Map<string, { n: number; v: number }>();
  for (const e of f.expenses) {
    const c = cat.get(e.category) || { n: 0, v: 0 };
    c.n += 1;
    c.v += e.amount;
    cat.set(e.category, c);
  }
  const catRows = [...cat.entries()].sort((a, b) => b[1].v - a[1].v).map(([k, c]) => [k, c.n, r0(c.v), pct(c.v, T.exp)] as Cell[]);

  const statement: ReportTable = {
    title: 'Profit & Loss Statement',
    subtitle: 'Credit notes reduce revenue; restocked returns reduce COGS. Expenses are shop-wide (not filtered by mode/counter).',
    columns: ['Line Item', 'Amount (LKR)', '% of Net Revenue'],
    kinds: ['text', 'money', 'pct'],
    rows: [
      ['Wholesale Sales', r0(T.wholesale), pct(T.wholesale, T.net)],
      ['Retail Sales', r0(T.retail), pct(T.retail, T.net)],
      ['Gross Revenue (Wholesale + Retail)', r0(grossSales), pct(grossSales, T.net)],
      ['Less: Credit Notes / Returns', -r0(T.returns), -pct(T.returns, T.net)],
      ['Net Revenue', r0(T.net), T.net > 0 ? 100 : 0],
      ['Less: Cost of Goods Sold (net of restocked returns)', -r0(T.cogs), -pct(T.cogs, T.net)],
      ['Gross Profit', r0(T.gp), grossMargin],
      ['Less: Shop Expenses', -r0(T.exp), -pct(T.exp, T.net)],
      ['Net Profit', r0(T.np), margin]
    ],
    rowTones: [null, null, null, null, 'amber', null, 'emerald', null, T.np >= 0 ? 'emerald' : 'rose']
  };

  const view: ReportView = {
    key: 'pnl',
    label: 'Profit & Loss Summary',
    description: 'Gross revenue, cost of goods sold, shop expenses and net operating margin for the selected period.',
    kpis: [
      { label: 'Gross Revenue', value: r0(grossSales), format: 'money', tone: 'slate', hint: `Wholesale ${Math.round(pct(T.wholesale, grossSales))}% • Retail ${Math.round(pct(T.retail, grossSales))}%` },
      { label: 'Cost of Goods Sold', value: r0(T.cogs), format: 'money', tone: 'amber', hint: T.returns > 0 ? `Net of returns • ${Math.round(T.returns).toLocaleString('en-US')} credited` : 'From cost price snapshots' },
      { label: 'Shop Expenses', value: r0(T.exp), format: 'money', tone: 'rose', hint: `${f.expenses.length} expense entr${f.expenses.length === 1 ? 'y' : 'ies'}` },
      { label: 'Net Profit', value: r0(T.np), format: 'money', tone: T.np >= 0 ? 'emerald' : 'rose', hint: `Gross profit ${Math.round(T.gp).toLocaleString('en-US')} (${grossMargin.toFixed(1)}%)` },
      { label: 'Net Operating Margin', value: margin, format: 'pct', tone: 'amber', hint: 'Pettah benchmark: 28%+' }
    ],
    tables: [
      statement,
      {
        title: 'Daily Breakdown',
        columns: ['Date', 'Bills', 'Wholesale', 'Retail', 'Returns', 'Net Revenue', 'COGS', 'Gross Profit', 'Expenses', 'Net Profit'],
        kinds: ['text', 'int', 'money', 'money', 'money', 'money', 'money', 'money', 'money', 'money'],
        rows,
        rowTones: tones,
        barColumn: 5,
        totals: ['TOTAL', T.bills, r0(T.wholesale), r0(T.retail), r0(T.returns), r0(T.net), r0(T.cogs), r0(T.gp), r0(T.exp), r0(T.np)]
      },
      {
        title: 'Shop Expenses by Category',
        columns: ['Category', 'Entries', 'Amount', 'Share %'],
        kinds: ['text', 'int', 'money', 'pct'],
        rows: catRows,
        barColumn: 2,
        totals: catRows.length ? ['TOTAL', f.expenses.length, r0(T.exp), 100] : undefined,
        emptyHint: 'No expenses recorded in this period.'
      }
    ]
  };
  return { view, daily, grossSales, wholesale: T.wholesale, retail: T.retail };
}

// ---------------------------------------------------------------------------
// 2) Fast-moving & top-selling watches
// ---------------------------------------------------------------------------
function buildFastMovers(f: FilteredData, products: Map<string, ProductAgg>, watchesById: Map<string, WatchItem>): ReportView {
  const list = [...products.values()]
    .filter((a) => a.unitsSold > 0)
    .sort((a, b) => netUnits(b) - netUnits(a) || netRevenue(b) - netRevenue(a));
  const rows: Cell[][] = [];
  const T = { sold: 0, ret: 0, net: 0, rev: 0, gm: 0 };
  list.forEach((a, idx) => {
    const units = netUnits(a);
    const rev = netRevenue(a);
    const gm = rev - netCost(a);
    const vel = units / f.days;
    const stock = watchesById.get(a.productId)?.stock ?? 0;
    const cover = vel > 0 ? Math.round(stock / vel) : 0;
    rows.push([idx + 1, a.sku, a.name, a.brand, a.unitsSold, a.unitsReturned, units, r0(rev), r0(gm), pct(gm, rev), r2(vel), stock, vel > 0 ? cover : '—']);
    T.sold += a.unitsSold;
    T.ret += a.unitsReturned;
    T.net += units;
    T.rev += rev;
    T.gm += gm;
  });
  const top = list[0];
  const best = [...list].sort((a, b) => netRevenue(b) - netCost(b) - (netRevenue(a) - netCost(a)))[0];
  return {
    key: 'fast',
    label: 'Fast-Moving & Top-Selling Watches',
    description: 'Velocity leaderboard by net units sold and gross margin contribution in the selected period.',
    kpis: [
      { label: 'Units Sold (net)', value: T.net, format: 'int', tone: 'slate', hint: `${T.ret} returned` },
      { label: 'Avg Velocity / Day', value: r2(T.net / f.days), format: 'dec', tone: 'amber', hint: `${list.length} SKUs moved` },
      { label: 'Top Seller', value: top ? netUnits(top) : 0, format: 'int', tone: 'emerald', hint: top ? `${top.name} (${top.sku})` : 'No sales yet' },
      { label: 'Top Margin Contributor', value: best ? r0(netRevenue(best) - netCost(best)) : 0, format: 'money', tone: 'emerald', hint: best ? best.name : '—' }
    ],
    tables: [
      {
        title: 'Velocity Leaderboard',
        subtitle: 'Revenue is net of line & pro-rated bill discounts and credit notes. Days of cover = current stock ÷ velocity.',
        columns: ['#', 'SKU', 'Watch', 'Brand', 'Sold', 'Returned', 'Net Units', 'Revenue', 'Gross Margin', 'Margin %', 'Velocity/Day', 'Stock', 'Days Cover'],
        kinds: ['int', 'text', 'text', 'text', 'int', 'int', 'int', 'money', 'money', 'pct', 'dec', 'int', 'int'],
        rows,
        barColumn: 6,
        totals: rows.length ? ['', '', 'TOTAL', '', T.sold, T.ret, T.net, r0(T.rev), r0(T.gm), pct(T.gm, T.rev), r2(T.net / f.days), '', ''] : undefined,
        emptyHint: 'No watches sold in this period.'
      }
    ]
  };
}

// ---------------------------------------------------------------------------
// 3) Low stock & dead stock
// ---------------------------------------------------------------------------
function buildStock(input: EngineInput, f: FilteredData, products: Map<string, ProductAgg>, now: number): ReportView {
  const lastSold = new Map<string, number>();
  for (const inv of input.invoices) {
    for (const it of inv.items) if ((lastSold.get(it.productId) || 0) < inv.createdAt) lastSold.set(it.productId, inv.createdAt);
  }
  const low = input.watches.filter(isLowStock).sort((a, b) => a.stock - b.stock || a.sku.localeCompare(b.sku));
  const lowRows: Cell[][] = [];
  const lowTones: Array<RowTone | null> = [];
  for (const w of low) {
    const units = netUnits(products.get(w.id));
    const vel = units / f.days;
    const reorder = Math.max(0, Math.max(w.lowStockThreshold * 2, Math.ceil(vel * 30)) - w.stock);
    const status = w.stock === 0 ? 'OUT OF STOCK' : w.stock <= w.lowStockThreshold / 2 ? 'CRITICAL' : 'LOW';
    lowRows.push([w.sku, `${w.brand} ${w.model}`, w.brand, w.stock, w.lowStockThreshold, units, r2(vel), vel > 0 ? Math.round(w.stock / vel) : '—', reorder, status]);
    lowTones.push(status === 'LOW' ? 'amber' : 'rose');
  }

  const slowCutoff = Math.max(1, Math.round(f.days / 15));
  const dead = input.watches
    .filter((w) => w.stock > 0 && netUnits(products.get(w.id)) <= slowCutoff)
    .map((w) => ({ w, units: netUnits(products.get(w.id)), capital: w.stock * w.costPrice }))
    .sort((a, b) => b.capital - a.capital);
  const deadRows: Cell[][] = [];
  const deadTones: Array<RowTone | null> = [];
  const D = { stock: 0, units: 0, cap: 0, retail: 0 };
  for (const { w, units, capital } of dead) {
    const ls = lastSold.get(w.id);
    const idle = ls ? Math.floor((now - ls) / DAY_MS) : null;
    const status = units === 0 ? 'DEAD' : 'SLOW';
    deadRows.push([w.sku, `${w.brand} ${w.model}`, w.brand, w.stock, units, r0(w.costPrice), r0(capital), r0(w.stock * w.retailPrice), ls ? toDateKey(ls) : 'Never', idle ?? '—', status]);
    deadTones.push(status === 'DEAD' ? 'rose' : 'amber');
    D.stock += w.stock;
    D.units += units;
    D.cap += capital;
    D.retail += w.stock * w.retailPrice;
  }
  const deadCount = dead.filter((d) => d.units === 0).length;
  return {
    key: 'stock',
    label: 'Low Stock & Dead Stock',
    description: 'Items at/below their reorder threshold alongside slow-moving SKUs tying up capital.',
    kpis: [
      { label: 'Low Stock SKUs', value: low.length, format: 'int', tone: 'rose', hint: 'At or below threshold' },
      { label: 'Out of Stock', value: low.filter((w) => w.stock === 0).length, format: 'int', tone: 'rose', hint: 'Zero sellable units' },
      { label: 'Dead / Slow SKUs', value: dead.length, format: 'int', tone: 'amber', hint: `${deadCount} with zero sales • slow ≤ ${slowCutoff} units` },
      { label: 'Capital Tied (Cost)', value: r0(D.cap), format: 'money', tone: 'amber', hint: `Retail value ${Math.round(D.retail).toLocaleString('en-US')}` }
    ],
    tables: [
      {
        title: 'Below Reorder Threshold',
        subtitle: 'Suggested reorder targets 2× threshold or 30 days of current velocity, whichever is higher. Snapshot of current stock.',
        columns: ['SKU', 'Watch', 'Brand', 'Stock', 'Threshold', 'Sold (period)', 'Velocity/Day', 'Days Cover', 'Suggested Reorder', 'Status'],
        kinds: ['text', 'text', 'text', 'int', 'int', 'int', 'dec', 'int', 'int', 'text'],
        rows: lowRows,
        rowTones: lowTones,
        emptyHint: 'All watches are above their reorder thresholds.'
      },
      {
        title: 'Dead & Slow-Moving Stock',
        subtitle: `SKUs in stock with ≤ ${slowCutoff} net unit(s) sold in the selected period, ranked by capital tied up at cost.`,
        columns: ['SKU', 'Watch', 'Brand', 'Stock', 'Sold (period)', 'Unit Cost', 'Capital Tied', 'Retail Value', 'Last Sold', 'Days Idle', 'Status'],
        kinds: ['text', 'text', 'text', 'int', 'int', 'money', 'money', 'money', 'text', 'int', 'text'],
        rows: deadRows,
        rowTones: deadTones,
        barColumn: 6,
        totals: deadRows.length ? ['TOTAL', '', '', D.stock, D.units, '', r0(D.cap), r0(D.retail), '', '', ''] : undefined,
        emptyHint: 'No dead or slow-moving stock in this period.'
      }
    ]
  };
}

// ---------------------------------------------------------------------------
// 4) Counter & cashier performance
// ---------------------------------------------------------------------------
function buildCounters(input: EngineInput, f: FilteredData): ReportView {
  type Agg = { bills: number; units: number; revenue: number; gross: number; lineDisc: number; billDisc: number; ws: number; rt: number };
  const empty = (): Agg => ({ bills: 0, units: 0, revenue: 0, gross: 0, lineDisc: 0, billDisc: 0, ws: 0, rt: 0 });
  const counters = new Map<string, Agg>();
  const visibleCounters = input.filters.counter === 'ALL' ? input.settings.counters : [input.filters.counter];
  visibleCounters.forEach((c) => counters.set(c, empty()));
  const cashiers = new Map<string, Agg & { name: string; counters: Set<string> }>();
  const permName = new Map(input.permissions.map((p) => [p.userId, p.displayName]));

  for (const inv of f.invoices) {
    const c = counters.get(inv.counterId) || empty();
    counters.set(inv.counterId, c);
    let k = cashiers.get(inv.cashierId);
    if (!k) {
      k = { ...empty(), name: inv.cashierName || permName.get(inv.cashierId) || inv.cashierId, counters: new Set() };
      cashiers.set(inv.cashierId, k);
    }
    k.counters.add(inv.counterId);
    const units = sum(inv.items, (i) => i.qty);
    const gross = sum(inv.items, (i) => i.unitPrice * i.qty);
    const lineDisc = sum(inv.items, (i) => i.discount);
    for (const a of [c, k]) {
      a.bills += 1;
      a.units += units;
      a.revenue += inv.grandTotal;
      a.gross += gross;
      a.lineDisc += lineDisc;
      a.billDisc += inv.cartDiscount || 0;
      if (inv.mode === 'WHOLESALE') a.ws += 1;
      else a.rt += 1;
    }
  }
  const totalRev = sum(f.invoices, (i) => i.grandTotal);
  const T = empty();
  const counterRows: Cell[][] = [...counters.entries()].map(([name, a]) => {
    T.bills += a.bills;
    T.units += a.units;
    T.revenue += a.revenue;
    T.gross += a.gross;
    T.lineDisc += a.lineDisc;
    T.billDisc += a.billDisc;
    T.ws += a.ws;
    T.rt += a.rt;
    return [name, a.bills, a.ws, a.rt, a.units, r0(a.revenue), r0(a.bills ? a.revenue / a.bills : 0), r0(a.lineDisc), r0(a.billDisc), r0(a.lineDisc + a.billDisc), pct(a.revenue, totalRev)];
  });
  const cashierList = [...cashiers.values()].sort((a, b) => b.revenue - a.revenue);
  const cashierRows: Cell[][] = cashierList.map((a) => [
    a.name,
    [...a.counters].join(', '),
    a.bills,
    a.units,
    r0(a.revenue),
    r0(a.bills ? a.revenue / a.bills : 0),
    r0(a.lineDisc + a.billDisc),
    pct(a.lineDisc + a.billDisc, a.gross)
  ]);
  const best = [...counters.entries()].sort((a, b) => b[1].revenue - a[1].revenue)[0];
  const totalDisc = T.lineDisc + T.billDisc;
  return {
    key: 'counters',
    label: '3-Cashier Counter Performance',
    description: 'Per-counter and per-cashier bill count, revenue, average bill value and total discounts granted.',
    kpis: [
      { label: 'Bills Issued', value: T.bills, format: 'int', tone: 'slate', hint: `${T.ws} wholesale • ${T.rt} retail` },
      { label: 'Average Bill Value', value: r0(T.bills ? T.revenue / T.bills : 0), format: 'money', tone: 'amber', hint: `${T.units} units billed` },
      { label: 'Discounts Granted', value: r0(totalDisc), format: 'money', tone: 'rose', hint: `${pct(totalDisc, T.gross).toFixed(1)}% of list value` },
      { label: 'Top Counter', value: best ? r0(best[1].revenue) : 0, format: 'money', tone: 'emerald', hint: best && best[1].revenue > 0 ? best[0] : 'No sales yet' }
    ],
    tables: [
      {
        title: 'Counter Performance',
        columns: ['Counter', 'Bills', 'Wholesale Bills', 'Retail Bills', 'Units', 'Revenue', 'Avg Bill', 'Line Discounts', 'Bill Discounts', 'Total Discounts', 'Share %'],
        kinds: ['text', 'int', 'int', 'int', 'int', 'money', 'money', 'money', 'money', 'money', 'pct'],
        rows: counterRows,
        barColumn: 5,
        totals: ['TOTAL', T.bills, T.ws, T.rt, T.units, r0(T.revenue), r0(T.bills ? T.revenue / T.bills : 0), r0(T.lineDisc), r0(T.billDisc), r0(totalDisc), T.revenue > 0 ? 100 : 0]
      },
      {
        title: 'Cashier Performance',
        columns: ['Cashier', 'Counter(s)', 'Bills', 'Units', 'Revenue', 'Avg Bill', 'Discounts Granted', 'Discount % of List'],
        kinds: ['text', 'text', 'int', 'int', 'money', 'money', 'money', 'pct'],
        rows: cashierRows,
        barColumn: 4,
        emptyHint: 'No bills issued in this period.'
      }
    ]
  };
}

// ---------------------------------------------------------------------------
// 5) Payment method breakdown
// ---------------------------------------------------------------------------
function buildPayments(input: EngineInput, f: FilteredData): ReportView {
  const total = sum(f.invoices, (i) => i.grandTotal);
  const by = (m: PaymentMethod) => f.invoices.filter((i) => i.paymentMethod === m);
  const rows: Cell[][] = PAYMENT_METHODS.map((m) => {
    const list = by(m);
    const v = sum(list, (i) => i.grandTotal);
    const ws = sum(list.filter((i) => i.mode === 'WHOLESALE'), (i) => i.grandTotal);
    return [PAYMENT_LABELS[m], list.length, r0(v), pct(v, total), r0(list.length ? v / list.length : 0), r0(ws), r0(v - ws)];
  });
  const ws = sum(f.invoices.filter((i) => i.mode === 'WHOLESALE'), (i) => i.grandTotal);

  const counterNames = Array.from(new Set([...(input.filters.counter === 'ALL' ? input.settings.counters : [input.filters.counter]), ...f.invoices.map((i) => i.counterId)]));
  const recon: Cell[][] = counterNames.map((c) => {
    const list = f.invoices.filter((i) => i.counterId === c);
    const vals = PAYMENT_METHODS.map((m) => r0(sum(list.filter((i) => i.paymentMethod === m), (i) => i.grandTotal)));
    return [c, ...vals, r0(sum(list, (i) => i.grandTotal))];
  });
  const reconTotals: Cell[] = ['TOTAL', ...PAYMENT_METHODS.map((m) => r0(sum(by(m), (i) => i.grandTotal))), r0(total)];
  const cash = sum(by('CASH'), (i) => i.grandTotal);
  const credit = sum(by('CREDIT'), (i) => i.grandTotal);
  return {
    key: 'payments',
    label: 'Payment Method Breakdown',
    description: 'Reconciliation across Cash, Card, Bank Transfer and Debtor Credit for the selected period.',
    kpis: [
      { label: 'Total Collected + Credit', value: r0(total), format: 'money', tone: 'slate', hint: `${f.invoices.length} bills` },
      { label: 'Cash in Drawer (expected)', value: r0(cash), format: 'money', tone: 'emerald', hint: `${pct(cash, total).toFixed(1)}% of sales` },
      { label: 'Card + Bank Transfer', value: r0(sum(by('CARD'), (i) => i.grandTotal) + sum(by('BANK_TRANSFER'), (i) => i.grandTotal)), format: 'money', tone: 'amber', hint: 'Settles to bank' },
      { label: 'Debtor Credit Issued', value: r0(credit), format: 'money', tone: 'rose', hint: 'Added to dealer receivables' }
    ],
    tables: [
      {
        title: 'Payment Methods',
        columns: ['Method', 'Bills', 'Total', 'Share %', 'Avg Bill', 'Wholesale', 'Retail'],
        kinds: ['text', 'int', 'money', 'pct', 'money', 'money', 'money'],
        rows,
        barColumn: 2,
        totals: ['TOTAL', f.invoices.length, r0(total), total > 0 ? 100 : 0, r0(f.invoices.length ? total / f.invoices.length : 0), r0(ws), r0(total - ws)]
      },
      {
        title: 'Counter × Method Reconciliation',
        subtitle: 'Use this to tally each counter drawer and card terminal at end of shift.',
        columns: ['Counter', ...PAYMENT_METHODS.map((m) => PAYMENT_LABELS[m]), 'Total'],
        kinds: ['text', ...PAYMENT_METHODS.map(() => 'money' as CellKind), 'money'],
        rows: recon,
        totals: reconTotals
      }
    ]
  };
}

// ---------------------------------------------------------------------------
// 6) Brand performance & stock valuation
// ---------------------------------------------------------------------------
function buildBrands(input: EngineInput, products: Map<string, ProductAgg>): ReportView {
  type B = { skus: number; units: number; rev: number; gm: number; stock: number; cost: number; ws: number; rt: number };
  const brands = new Map<string, B>();
  const get = (k: string) => {
    let b = brands.get(k);
    if (!b) {
      b = { skus: 0, units: 0, rev: 0, gm: 0, stock: 0, cost: 0, ws: 0, rt: 0 };
      brands.set(k, b);
    }
    return b;
  };
  for (const w of input.watches) {
    const b = get(w.brand || '—');
    b.skus += 1;
    b.stock += w.stock;
    b.cost += w.stock * w.costPrice;
    b.ws += w.stock * w.wholesalePrice;
    b.rt += w.stock * w.retailPrice;
  }
  const brandById = new Map(input.watches.map((w) => [w.id, w.brand || '—']));
  for (const a of products.values()) {
    const b = get(brandById.get(a.productId) || a.brand);
    b.units += netUnits(a);
    b.rev += netRevenue(a);
    b.gm += netRevenue(a) - netCost(a);
  }
  const list = [...brands.entries()].sort((a, b) => b[1].rev - a[1].rev || b[1].cost - a[1].cost);
  const T: B = { skus: 0, units: 0, rev: 0, gm: 0, stock: 0, cost: 0, ws: 0, rt: 0 };
  const rows: Cell[][] = list.map(([name, b]) => {
    (Object.keys(T) as Array<keyof B>).forEach((k) => (T[k] += b[k]));
    return [name, b.skus, b.units, r0(b.rev), r0(b.gm), pct(b.gm, b.rev), b.stock, r0(b.cost), r0(b.ws), r0(b.rt)];
  });
  const top = list[0];
  return {
    key: 'brands',
    label: 'Brand Performance & Stock Valuation',
    description: 'Sales performance in the period and current inventory value at Cost, Wholesale and Retail prices by brand.',
    kpis: [
      { label: 'Stock Value @ Cost', value: r0(T.cost), format: 'money', tone: 'slate', hint: `${T.stock} units on hand` },
      { label: 'Stock Value @ Wholesale', value: r0(T.ws), format: 'money', tone: 'emerald', hint: `+${Math.round(T.ws - T.cost).toLocaleString('en-US')} over cost` },
      { label: 'Stock Value @ Retail', value: r0(T.rt), format: 'money', tone: 'amber', hint: `+${Math.round(T.rt - T.cost).toLocaleString('en-US')} over cost` },
      { label: 'Top Brand (period)', value: top ? r0(top[1].rev) : 0, format: 'money', tone: 'emerald', hint: top && top[1].rev > 0 ? `${top[0]} • ${top[1].units} units` : 'No sales yet' }
    ],
    tables: [
      {
        title: 'Brand Performance & Valuation',
        subtitle: 'Units / revenue / margin for the selected period (net of returns); stock values are a live snapshot.',
        columns: ['Brand', 'SKUs', 'Units Sold', 'Revenue', 'Gross Margin', 'Margin %', 'Stock Units', 'Value @ Cost', 'Value @ Wholesale', 'Value @ Retail'],
        kinds: ['text', 'int', 'int', 'money', 'money', 'pct', 'int', 'money', 'money', 'money'],
        rows,
        barColumn: 3,
        totals: rows.length ? ['TOTAL', T.skus, T.units, r0(T.rev), r0(T.gm), pct(T.gm, T.rev), T.stock, r0(T.cost), r0(T.ws), r0(T.rt)] : undefined,
        emptyHint: 'No watches in inventory.'
      }
    ]
  };
}

// ---------------------------------------------------------------------------
// 7) Debtors & creditors aging (snapshot as of now)
// ---------------------------------------------------------------------------
function daysUntilKey(dateKey: string, now: number): number | null {
  if (!dateKey) return null;
  return Math.round((startOfDay(parseDateKey(dateKey)) - startOfDay(now)) / DAY_MS);
}

function buildAging(input: EngineInput, now: number): ReportView {
  const creditDays = input.settings.debtorCreditDays || 30;
  const debtors = input.debtors.filter((d) => d.balance > 0).sort((a, b) => a.lastActivity - b.lastActivity);
  const R = { limit: 0, bal: 0, b0: 0, b1: 0, b2: 0, overdue: 0 };
  const dRows: Cell[][] = [];
  const dTones: Array<RowTone | null> = [];
  for (const d of debtors) {
    const idle = Math.max(0, Math.floor((now - d.lastActivity) / DAY_MS));
    const util = pct(d.balance, d.creditLimit);
    const overdue = idle > creditDays || (d.creditLimit > 0 && d.balance >= d.creditLimit * 0.9);
    const b0 = idle <= 30 ? d.balance : 0;
    const b1 = idle > 30 && idle <= 60 ? d.balance : 0;
    const b2 = idle > 60 ? d.balance : 0;
    const status = idle > creditDays ? 'OVERDUE' : overdue ? 'LIMIT ≥90%' : 'CURRENT';
    dRows.push([d.name, d.city, d.phone, r0(d.creditLimit), r0(d.balance), util, toDateKey(d.lastActivity), idle, r0(b0), r0(b1), r0(b2), status]);
    dTones.push(overdue ? 'rose' : null);
    R.limit += d.creditLimit;
    R.bal += d.balance;
    R.b0 += b0;
    R.b1 += b1;
    R.b2 += b2;
    if (overdue) R.overdue += d.balance;
  }

  const creditors = input.creditors.filter((c) => c.balance > 0).sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  const P = { bal: 0, overdue: 0, soon: 0, later: 0 };
  const cRows: Cell[][] = [];
  const cTones: Array<RowTone | null> = [];
  for (const c of creditors) {
    const du = daysUntilKey(c.dueDate, now);
    const overdue = du != null && du < 0 ? c.balance : 0;
    const soon = du != null && du >= 0 && du <= 7 ? c.balance : 0;
    const later = du == null || du > 7 ? c.balance : 0;
    const status = du == null ? 'NO DUE DATE' : du < 0 ? `OVERDUE ${-du}d` : du === 0 ? 'DUE TODAY' : du <= 7 ? `DUE IN ${du}d` : 'SCHEDULED';
    cRows.push([c.name, c.city, c.phone, r0(c.balance), c.dueDate || '—', du ?? '—', r0(overdue), r0(soon), r0(later), status]);
    cTones.push(overdue > 0 ? 'rose' : soon > 0 ? 'amber' : null);
    P.bal += c.balance;
    P.overdue += overdue;
    P.soon += soon;
    P.later += later;
  }
  return {
    key: 'aging',
    label: 'Debtors & Creditors Aging',
    description: `Live snapshot of receivables vs payables as of ${toDateKey(now)}. Dealers are overdue after ${creditDays} days without settlement or at ≥90% of credit limit.`,
    kpis: [
      { label: 'Total Receivables', value: r0(R.bal), format: 'money', tone: 'emerald', hint: `${debtors.length} dealer(s) with balance` },
      { label: 'Overdue Receivables', value: r0(R.overdue), format: 'money', tone: 'rose', hint: `60+ days: ${Math.round(R.b2).toLocaleString('en-US')}` },
      { label: 'Total Payables', value: r0(P.bal), format: 'money', tone: 'amber', hint: `${creditors.length} supplier(s) with balance` },
      { label: 'Net Credit Position', value: r0(R.bal - P.bal), format: 'money', tone: R.bal - P.bal >= 0 ? 'emerald' : 'rose', hint: `Due ≤7d + overdue payables: ${Math.round(P.soon + P.overdue).toLocaleString('en-US')}` }
    ],
    tables: [
      {
        title: 'Receivables Aging — Debtors (Wholesale Dealers)',
        subtitle: 'Age buckets are based on days since the dealer’s last activity (bill, return or settlement).',
        columns: ['Dealer', 'City', 'Phone', 'Credit Limit', 'Balance', 'Utilisation %', 'Last Activity', 'Days Idle', '0–30 Days', '31–60 Days', '60+ Days', 'Status'],
        kinds: ['text', 'text', 'text', 'money', 'money', 'pct', 'text', 'int', 'money', 'money', 'money', 'text'],
        rows: dRows,
        rowTones: dTones,
        barColumn: 4,
        totals: dRows.length ? ['TOTAL', '', '', r0(R.limit), r0(R.bal), pct(R.bal, R.limit), '', '', r0(R.b0), r0(R.b1), r0(R.b2), ''] : undefined,
        emptyHint: 'No outstanding dealer balances.'
      },
      {
        title: 'Payables Aging — Creditors (Importers & Suppliers)',
        columns: ['Supplier', 'City', 'Phone', 'Balance', 'Due Date', 'Days to Due', 'Overdue', 'Due ≤ 7 Days', 'Later', 'Status'],
        kinds: ['text', 'text', 'text', 'money', 'text', 'int', 'money', 'money', 'money', 'text'],
        rows: cRows,
        rowTones: cTones,
        barColumn: 3,
        totals: cRows.length ? ['TOTAL', '', '', r0(P.bal), '', '', r0(P.overdue), r0(P.soon), r0(P.later), ''] : undefined,
        emptyHint: 'No outstanding supplier balances.'
      }
    ]
  };
}

// ---------------------------------------------------------------------------
// 8) Returns & credit notes audit
// ---------------------------------------------------------------------------
function buildReturns(f: FilteredData, invoicesById: Map<string, Invoice>, watchesById: Map<string, WatchItem>, grossSales: number): ReportView {
  const list = [...f.returns].sort((a, b) => b.createdAt - a.createdAt);
  const T = { units: 0, restocked: 0, defective: 0, credit: 0 };
  const rows: Cell[][] = [];
  const tones: Array<RowTone | null> = [];
  const bySku = new Map<string, { sku: string; name: string; units: number; restocked: number; defective: number; credit: number }>();
  for (const r of list) {
    const units = sum(r.items, (i) => i.qty);
    const restocked = r.restockInventory ? units : 0;
    const defective = r.restockInventory ? 0 : units;
    const inv = invoicesById.get(r.originalInvoiceId);
    rows.push([
      r.creditNoteNo,
      toDateKey(r.createdAt),
      r.originalInvoiceNo,
      r.partyName,
      inv?.counterId || '—',
      r.items.map((i) => `${i.qty}× ${i.sku}`).join(', '),
      units,
      restocked,
      defective,
      r0(r.totalCreditNote),
      r.processedBy
    ]);
    tones.push(defective > 0 ? 'rose' : null);
    T.units += units;
    T.restocked += restocked;
    T.defective += defective;
    T.credit += r.totalCreditNote;
    for (const it of r.items) {
      const w = watchesById.get(it.productId);
      const s = bySku.get(it.productId) || { sku: w?.sku || it.sku, name: w ? `${w.brand} ${w.model}` : it.name || it.sku, units: 0, restocked: 0, defective: 0, credit: 0 };
      s.units += it.qty;
      if (r.restockInventory) s.restocked += it.qty;
      else s.defective += it.qty;
      s.credit += it.refundUnitPrice * it.qty;
      bySku.set(it.productId, s);
    }
  }
  const skuRows: Cell[][] = [...bySku.values()].sort((a, b) => b.units - a.units).map((s) => [s.sku, s.name, s.units, s.restocked, s.defective, r0(s.credit)]);
  return {
    key: 'returns',
    label: 'Wholesale Returns & Credit Notes Audit',
    description: 'Complete log of credit notes issued in the period with restocked vs defective (quarantined) counts.',
    kpis: [
      { label: 'Credit Notes Issued', value: list.length, format: 'int', tone: 'slate', hint: `${T.units} unit(s) returned` },
      { label: 'Total Credited', value: r0(T.credit), format: 'money', tone: 'rose', hint: `Return rate ${pct(T.credit, grossSales).toFixed(1)}% of gross sales` },
      { label: 'Restocked Units', value: T.restocked, format: 'int', tone: 'emerald', hint: 'Back to sellable stock' },
      { label: 'Defective / Quarantined', value: T.defective, format: 'int', tone: 'amber', hint: 'Held out of sellable stock' }
    ],
    tables: [
      {
        title: 'Credit Note Register',
        columns: ['Credit Note', 'Date', 'Original Invoice', 'Party', 'Counter', 'Items', 'Units', 'Restocked', 'Defective', 'Credited', 'Processed By'],
        kinds: ['text', 'text', 'text', 'text', 'text', 'text', 'int', 'int', 'int', 'money', 'text'],
        rows,
        rowTones: tones,
        totals: rows.length ? ['TOTAL', '', '', '', '', '', T.units, T.restocked, T.defective, r0(T.credit), ''] : undefined,
        emptyHint: 'No credit notes were issued in this period.'
      },
      {
        title: 'Returned Watches by SKU',
        columns: ['SKU', 'Watch', 'Units Returned', 'Restocked', 'Defective', 'Credited'],
        kinds: ['text', 'text', 'int', 'int', 'int', 'money'],
        rows: skuRows,
        barColumn: 2,
        totals: skuRows.length ? ['TOTAL', '', T.units, T.restocked, T.defective, r0(T.credit)] : undefined,
        emptyHint: 'No returned watches in this period.'
      }
    ]
  };
}

// ---------------------------------------------------------------------------
// Cell formatting (shared by screen + PDF)
// ---------------------------------------------------------------------------
export function cellKind(table: ReportTable, col: number, value: Cell): CellKind {
  const k = table.kinds?.[col];
  if (k) return typeof value === 'number' ? k : 'text';
  return typeof value === 'number' ? 'int' : 'text';
}

export function formatCell(value: Cell, kind: CellKind): string {
  if (typeof value !== 'number') return value;
  switch (kind) {
    case 'money':
      return Math.round(value).toLocaleString('en-US');
    case 'pct':
      return `${value.toFixed(1)}%`;
    case 'dec':
      return value.toFixed(2);
    case 'int':
      return Number.isInteger(value) ? value.toLocaleString('en-US') : value.toFixed(2);
    default:
      return String(value);
  }
}

export const isNumericKind = (k: CellKind) => k !== 'text';
