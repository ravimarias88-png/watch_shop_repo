// Dual Wholesale / Retail pricing engine shared by POS UI and checkout logic.
import type { CartLine, Invoice, InvoiceItem, ReturnRecord, SaleMode, WatchItem } from './types';
import { DAY_MS } from './format';

export const tierPrice = (w: Pick<WatchItem, 'wholesalePrice' | 'retailPrice'>, mode: SaleMode) =>
  mode === 'WHOLESALE' ? w.wholesalePrice : w.retailPrice;

export const unitPriceForLine = (line: CartLine, w: WatchItem, mode: SaleMode) =>
  line.unitPriceOverride != null && line.unitPriceOverride > 0 ? line.unitPriceOverride : tierPrice(w, mode);

export const lineNet = (line: CartLine, w: WatchItem, mode: SaleMode) =>
  Math.max(0, unitPriceForLine(line, w, mode) * line.qty - (line.itemDiscount || 0));

export interface CartTotals {
  gross: number; // before any discount
  lineDiscounts: number;
  subtotal: number; // after line discounts
  cartDiscount: number;
  grandTotal: number;
  totalItems: number;
  cost: number;
  grossProfit: number;
  marginPct: number;
  discountPct: number;
}

export function computeCartTotals(
  lines: CartLine[],
  watches: Record<string, WatchItem>,
  mode: SaleMode,
  cartDiscount: number
): CartTotals {
  let gross = 0;
  let lineDiscounts = 0;
  let subtotal = 0;
  let totalItems = 0;
  let cost = 0;
  for (const l of lines) {
    const w = watches[l.productId];
    if (!w) continue;
    const unit = unitPriceForLine(l, w, mode);
    gross += unit * l.qty;
    lineDiscounts += l.itemDiscount || 0;
    subtotal += lineNet(l, w, mode);
    totalItems += l.qty;
    cost += w.costPrice * l.qty;
  }
  const appliedCart = Math.min(Math.max(0, cartDiscount || 0), subtotal);
  const grandTotal = Math.max(0, subtotal - appliedCart);
  const grossProfit = grandTotal - cost;
  return {
    gross,
    lineDiscounts,
    subtotal,
    cartDiscount: appliedCart,
    grandTotal,
    totalItems,
    cost,
    grossProfit,
    marginPct: grandTotal > 0 ? (grossProfit / grandTotal) * 100 : 0,
    discountPct: gross > 0 ? ((lineDiscounts + appliedCart) / gross) * 100 : 0
  };
}

/** Effective per-unit refund value, accounting for line discount + pro-rated bill discount. */
export function effectiveUnitRefund(invoice: Invoice, item: InvoiceItem): number {
  const subtotal = invoice.items.reduce((s, i) => s + (i.unitPrice * i.qty - i.discount), 0);
  const lineNetValue = item.unitPrice * item.qty - item.discount;
  const billFactor = subtotal > 0 ? 1 - (invoice.cartDiscount || 0) / subtotal : 1;
  return Math.max(0, (lineNetValue / item.qty) * billFactor);
}

/** Quantity already returned per product for a given invoice. */
export function returnedQtyByProduct(invoiceId: string, returns: ReturnRecord[]): Record<string, number> {
  const map: Record<string, number> = {};
  returns
    .filter((r) => r.originalInvoiceId === invoiceId)
    .forEach((r) => r.items.forEach((it) => (map[it.productId] = (map[it.productId] || 0) + it.qty)));
  return map;
}

/** Rolling 30-day units sold per product (net of returns). */
export function sold30dMap(invoices: Invoice[], returns: ReturnRecord[], now = Date.now()): Record<string, number> {
  const since = now - 30 * DAY_MS;
  const map: Record<string, number> = {};
  invoices
    .filter((i) => i.createdAt >= since)
    .forEach((i) => i.items.forEach((it) => (map[it.productId] = (map[it.productId] || 0) + it.qty)));
  returns
    .filter((r) => r.createdAt >= since)
    .forEach((r) => r.items.forEach((it) => (map[it.productId] = Math.max(0, (map[it.productId] || 0) - it.qty))));
  return map;
}

export const isLowStock = (w: Pick<WatchItem, 'stock' | 'lowStockThreshold'>) => w.stock <= w.lowStockThreshold;

