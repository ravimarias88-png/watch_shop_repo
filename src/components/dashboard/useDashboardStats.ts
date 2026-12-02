'use client';
// ============================================================================
// Live Dashboard aggregations. Everything is derived from the real-time tenant
// lists (RTDB onValue / local storage listeners) so the numbers update the
// instant any counter bills, a return is processed or an expense is recorded.
// ============================================================================
import { useEffect, useMemo, useState } from 'react';
import { useTenant } from '@/lib/data/TenantProvider';
import { daysUntil, useAlerts } from '@/lib/alerts';
import { sold30dMap } from '@/lib/pricing';
import { endOfDay, startOfDay, toDateKey } from '@/lib/format';
import type { Creditor, ExpenseCategory, Invoice, WatchItem } from '@/lib/types';

/**
 * Start-of-today timestamp that rolls over automatically at local midnight
 * (a single timeout, not polling) so "Today" KPIs reset without a reload.
 */
export function useDayStart(): number {
  const [dayStart, setDayStart] = useState<number>(() => startOfDay());
  useEffect(() => {
    const msToMidnight = endOfDay() - Date.now() + 1_000;
    const t = window.setTimeout(() => setDayStart(startOfDay()), Math.max(1_000, msToMidnight));
    return () => window.clearTimeout(t);
  }, [dayStart]);
  return dayStart;
}

/** Compact LKR figure for chart axes / tight spaces, e.g. 1.2M, 450k. */
export function compactAmount(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${(n / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (a >= 1_000) return `${(n / 1_000).toFixed(a >= 100_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `${Math.round(n)}`;
}

export interface CounterStat {
  counter: string;
  amount: number;
  bills: number;
  wholesale: number;
  retail: number;
  /** % share of today's total sales (0–100) */
  share: number;
  configured: boolean;
}

export interface WeekDay {
  key: string;
  label: string;
  fullLabel: string;
  isToday: boolean;
  wholesale: number;
  retail: number;
  expenses: number;
  bills: number;
}

export interface FastMover {
  watch: WatchItem;
  units: number;
  rank: number;
}

export interface DashboardStats {
  dayStart: number;
  todayKey: string;
  // Sales
  sales: number;
  wholesale: number;
  retail: number;
  bills: number;
  wholesaleBills: number;
  retailBills: number;
  grossProfit: number;
  creditNotesToday: number;
  lastInvoice: Invoice | null;
  // Expenses
  expenses: number;
  expenseCount: number;
  topExpenseCategory: ExpenseCategory | null;
  // Net
  net: number;
  // Ledgers
  receivable: number;
  debtorCount: number;
  debtorsWithBalance: number;
  overdueDebtors: number;
  payable: number;
  creditorCount: number;
  creditorsWithBalance: number;
  nextDue: { creditor: Creditor; days: number } | null;
  // Analytics
  week: WeekDay[];
  weekMax: number;
  weekTotals: { wholesale: number; retail: number; expenses: number; net: number; bills: number };
  counters: CounterStat[];
  lowStock: WatchItem[];
  fastMovers: FastMover[];
}

export function useDashboardStats(): DashboardStats {
  const { lists, data } = useTenant();
  const { lowStock, overdueDebtors } = useAlerts();
  const dayStart = useDayStart();
  const counters = data.settings.counters;

  // ---- Today's sales, expenses & counter split ----------------------------
  const today = useMemo(() => {
    const todayKey = toDateKey(dayStart);
    let sales = 0;
    let wholesale = 0;
    let retail = 0;
    let wholesaleBills = 0;
    let retailBills = 0;
    let grossProfit = 0;
    const counterMap = new Map<string, CounterStat>();
    counters.forEach((c) => counterMap.set(c, { counter: c, amount: 0, bills: 0, wholesale: 0, retail: 0, share: 0, configured: true }));

    const todayInvoices: Invoice[] = [];
    for (const inv of lists.invoices) {
      if (inv.createdAt < dayStart) break; // newest-first ordering
      todayInvoices.push(inv);
      sales += inv.grandTotal;
      grossProfit += inv.grossProfit;
      if (inv.mode === 'WHOLESALE') {
        wholesale += inv.grandTotal;
        wholesaleBills += 1;
      } else {
        retail += inv.grandTotal;
        retailBills += 1;
      }
      const key = inv.counterId || 'Unassigned counter';
      const cs = counterMap.get(key) || { counter: key, amount: 0, bills: 0, wholesale: 0, retail: 0, share: 0, configured: false };
      cs.amount += inv.grandTotal;
      cs.bills += 1;
      if (inv.mode === 'WHOLESALE') cs.wholesale += inv.grandTotal;
      else cs.retail += inv.grandTotal;
      counterMap.set(key, cs);
    }
    const counterStats = Array.from(counterMap.values())
      .filter((c) => c.configured || c.bills > 0)
      .map((c) => ({ ...c, share: sales > 0 ? (c.amount / sales) * 100 : 0 }));

    let creditNotesToday = 0;
    for (const r of lists.returns) {
      if (r.createdAt < dayStart) break;
      creditNotesToday += r.totalCreditNote;
    }

    let expenses = 0;
    let expenseCount = 0;
    const byCat = new Map<ExpenseCategory, number>();
    for (const e of lists.expenses) {
      if (e.date !== todayKey) continue;
      expenses += e.amount;
      expenseCount += 1;
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amount);
    }
    let topExpenseCategory: ExpenseCategory | null = null;
    let topVal = 0;
    for (const [k, v] of byCat) {
      if (v > topVal) {
        topVal = v;
        topExpenseCategory = k;
      }
    }

    return {
      todayKey,
      sales,
      wholesale,
      retail,
      bills: todayInvoices.length,
      wholesaleBills,
      retailBills,
      grossProfit,
      creditNotesToday,
      lastInvoice: todayInvoices[0] || null,
      expenses,
      expenseCount,
      topExpenseCategory,
      net: sales - expenses,
      counters: counterStats
    };
  }, [lists.invoices, lists.returns, lists.expenses, counters, dayStart]);

  // ---- Ledgers -------------------------------------------------------------
  const ledgers = useMemo(() => {
    const receivable = lists.debtors.reduce((s, d) => s + Math.max(0, d.balance), 0);
    const debtorsWithBalance = lists.debtors.filter((d) => d.balance > 0).length;
    const owing = lists.creditors.filter((c) => c.balance > 0);
    const payable = owing.reduce((s, c) => s + c.balance, 0);
    const dated = owing.filter((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.dueDate)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const next = dated[0];
    return {
      receivable,
      debtorCount: lists.debtors.length,
      debtorsWithBalance,
      payable,
      creditorCount: lists.creditors.length,
      creditorsWithBalance: owing.length,
      nextDue: next ? { creditor: next, days: daysUntil(next.dueDate) } : null
    };
    // dayStart: recompute "days until" after midnight rollover
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lists.debtors, lists.creditors, dayStart]);

  // ---- 7-day Wholesale / Retail / Expense series -----------------------------
  const weekly = useMemo(() => {
    const days: WeekDay[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(dayStart);
      d.setDate(d.getDate() - i);
      days.push({
        key: toDateKey(d),
        label: i === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' }),
        fullLabel: d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }),
        isToday: i === 0,
        wholesale: 0,
        retail: 0,
        expenses: 0,
        bills: 0
      });
    }
    const index = new Map(days.map((d, i) => [d.key, i]));
    const first = new Date(dayStart);
    first.setDate(first.getDate() - 6);
    const since = first.getTime();
    for (const inv of lists.invoices) {
      if (inv.createdAt < since) break;
      const i = index.get(toDateKey(inv.createdAt));
      if (i == null) continue;
      if (inv.mode === 'WHOLESALE') days[i].wholesale += inv.grandTotal;
      else days[i].retail += inv.grandTotal;
      days[i].bills += 1;
    }
    for (const e of lists.expenses) {
      const i = index.get(e.date);
      if (i != null) days[i].expenses += e.amount;
    }
    const weekMax = Math.max(0, ...days.map((d) => Math.max(d.wholesale + d.retail, d.expenses)));
    const totals = days.reduce(
      (t, d) => ({
        wholesale: t.wholesale + d.wholesale,
        retail: t.retail + d.retail,
        expenses: t.expenses + d.expenses,
        bills: t.bills + d.bills,
        net: 0
      }),
      { wholesale: 0, retail: 0, expenses: 0, net: 0, bills: 0 }
    );
    totals.net = totals.wholesale + totals.retail - totals.expenses;
    return { week: days, weekMax, weekTotals: totals };
  }, [lists.invoices, lists.expenses, dayStart]);

  // ---- Rolling 30-day fast movers --------------------------------------------
  const fastMovers = useMemo<FastMover[]>(() => {
    const sold = sold30dMap(lists.invoices, lists.returns);
    return Object.entries(sold)
      .filter(([id, units]) => units > 0 && !!data.watches[id])
      .map(([id, units]) => ({ watch: data.watches[id], units }))
      .sort((a, b) => b.units - a.units || b.watch.stock - a.watch.stock)
      .slice(0, 4)
      .map((m, i) => ({ ...m, rank: i + 1 }));
    // dayStart: roll the 30-day window forward daily
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lists.invoices, lists.returns, data.watches, dayStart]);

  return useMemo<DashboardStats>(
    () => ({
      dayStart,
      ...today,
      ...ledgers,
      overdueDebtors: overdueDebtors.length,
      ...weekly,
      lowStock,
      fastMovers
    }),
    [dayStart, today, ledgers, overdueDebtors.length, weekly, lowStock, fastMovers]
  );
}
