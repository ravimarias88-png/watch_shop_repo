// ============================================================================
// Toggleable AI Insights Service (feature-flagged by settings.aiFeaturesEnabled)
// Deterministic, on-device heuristics: restock radar, revenue-mix analysis and
// POS margin guardrails. No data leaves the tenant.
// ============================================================================
import type { Invoice, ReturnRecord, SaleMode, WatchItem } from '../types';
import type { CartTotals } from '../pricing';
import { sold30dMap } from '../pricing';
import { startOfDay } from '../format';

export interface RestockSuggestion {
  watch: WatchItem;
  dailyVelocity: number;
  daysOfCover: number;
  suggestedReorderQty: number;
  urgency: 'CRITICAL' | 'HIGH' | 'WATCH';
}

export interface RevenueMix {
  wholesale: number;
  retail: number;
  wholesalePct: number;
  retailPct: number;
}

export interface DashboardInsight {
  headline: string;
  mix: RevenueMix;
  restock: RestockSuggestion[];
}

const TARGET_COVER_DAYS = 21;

export function restockRadar(watches: WatchItem[], invoices: Invoice[], returns: ReturnRecord[]): RestockSuggestion[] {
  const sold = sold30dMap(invoices, returns);
  return watches
    .map((w) => {
      const dailyVelocity = (sold[w.id] || 0) / 30;
      const daysOfCover = dailyVelocity > 0 ? w.stock / dailyVelocity : Infinity;
      const suggestedReorderQty = Math.max(0, Math.ceil(dailyVelocity * TARGET_COVER_DAYS - w.stock + w.lowStockThreshold));
      const urgency: RestockSuggestion['urgency'] =
        w.stock <= w.lowStockThreshold && daysOfCover < 3
          ? 'CRITICAL'
          : w.stock <= w.lowStockThreshold || daysOfCover < 7
          ? 'HIGH'
          : 'WATCH';
      return { watch: w, dailyVelocity, daysOfCover, suggestedReorderQty, urgency };
    })
    .filter((s) => s.watch.category !== 'ACCESSORY' || s.watch.stock <= s.watch.lowStockThreshold)
    .filter((s) => s.urgency !== 'WATCH' || s.daysOfCover < 14)
    .filter((s) => s.suggestedReorderQty > 0)
    .sort((a, b) => a.daysOfCover - b.daysOfCover);
}

export function revenueMix(invoices: Invoice[]): RevenueMix {
  const wholesale = invoices.filter((i) => i.mode === 'WHOLESALE').reduce((s, i) => s + i.grandTotal, 0);
  const retail = invoices.filter((i) => i.mode === 'RETAIL').reduce((s, i) => s + i.grandTotal, 0);
  const total = wholesale + retail;
  return {
    wholesale,
    retail,
    wholesalePct: total ? Math.round((wholesale / total) * 100) : 0,
    retailPct: total ? Math.round((retail / total) * 100) : 0
  };
}

export function dashboardInsight(watches: WatchItem[], invoices: Invoice[], returns: ReturnRecord[]): DashboardInsight {
  const today = invoices.filter((i) => i.createdAt >= startOfDay());
  const mix = revenueMix(today.length ? today : invoices);
  const restock = restockRadar(watches, invoices, returns).slice(0, 4);
  const dominant = mix.wholesalePct >= mix.retailPct ? `Wholesale drives ${mix.wholesalePct}%` : `Retail drives ${mix.retailPct}%`;
  const urgent = restock.filter((r) => r.urgency !== 'WATCH');
  const headline = urgent.length
    ? `${dominant} of today's billed volume. ${urgent
        .slice(0, 2)
        .map((r) => `${r.watch.brand} ${r.watch.model} (${r.watch.stock} left, ~${Number.isFinite(r.daysOfCover) ? r.daysOfCover.toFixed(1) : '∞'} days cover)`)
        .join(' and ')} need urgent restocking before weekend dealer orders.`
    : `${dominant} of today's billed volume. Stock cover is healthy across all fast-moving SKUs.`;
  return { headline, mix, restock };
}

export interface GuardrailMessage {
  level: 'info' | 'warn' | 'danger';
  text: string;
}

/** POS margin guardrail: warns when discounts erode import-cost margin, suggests cross-sells. */
export function marginGuardrail(mode: SaleMode, totals: CartTotals, cartProductIds: string[], watches: Record<string, WatchItem>): GuardrailMessage {
  if (totals.totalItems === 0) {
    return {
      level: 'info',
      text:
        mode === 'WHOLESALE'
          ? 'Wholesale dealer rates active. Keep total discount under 8% to protect import margin.'
          : 'Retail walk-in rates active. Suggest a spare leather strap (+LKR 1,200) at checkout.'
    };
  }
  if (totals.grossProfit < 0) {
    return { level: 'danger', text: `Bill is BELOW import cost by LKR ${Math.abs(Math.round(totals.grossProfit)).toLocaleString()}. Reduce discounts before completing.` };
  }
  const limit = mode === 'WHOLESALE' ? 8 : 12;
  if (totals.discountPct > limit) {
    return { level: 'warn', text: `Discount is ${totals.discountPct.toFixed(1)}% (guardrail ${limit}%). Margin now ${totals.marginPct.toFixed(1)}% — consider trimming the bill discount.` };
  }
  if (mode === 'RETAIL') {
    const hasAccessory = cartProductIds.some((id) => watches[id]?.category === 'ACCESSORY');
    if (!hasAccessory) {
      return { level: 'info', text: `Healthy ${totals.marginPct.toFixed(0)}% margin. Cross-sell: spare leather strap (+LKR 1,200) or a spare battery pack.` };
    }
  }
  return { level: 'info', text: `Margin protected at ${totals.marginPct.toFixed(1)}% with ${totals.discountPct.toFixed(1)}% total discount.` };
}

