'use client';
// Smart Action Centre alert engine (shared by the notification bell, sidebar
// badges and dashboard).
import { useMemo } from 'react';
import { useTenant } from './data/TenantProvider';
import { DAY_MS, startOfDay } from './format';
import type { Creditor, Debtor, ReturnRecord, WatchItem } from './types';
import { isLowStock } from './pricing';

export interface AlertItem {
  id: string;
  kind: 'LOW_STOCK' | 'OVERDUE_DEBTOR' | 'CREDITOR_DUE' | 'RETURN';
  title: string;
  detail: string;
  severity: 'high' | 'medium' | 'low';
  href: string;
  ts: number;
}

export interface Alerts {
  lowStock: WatchItem[];
  overdueDebtors: Debtor[];
  upcomingDues: Creditor[];
  recentReturns: ReturnRecord[];
  items: AlertItem[];
}

export function daysUntil(dateKey: string): number {
  if (!dateKey) return Infinity;
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - startOfDay()) / DAY_MS);
}

export function useAlerts(): Alerts {
  const { lists, data } = useTenant();
  return useMemo(() => {
    const creditDays = data.settings.debtorCreditDays || 30;
    const now = Date.now();
    const lowStock = lists.watches.filter(isLowStock).sort((a, b) => a.stock - b.stock);
    const overdueDebtors = lists.debtors.filter(
      (d) => d.balance > 0 && (now - d.lastActivity > creditDays * DAY_MS || d.balance >= d.creditLimit * 0.9)
    );
    const upcomingDues = lists.creditors.filter((c) => c.balance > 0 && daysUntil(c.dueDate) <= 7).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const recentReturns = lists.returns.filter((r) => now - r.createdAt < 7 * DAY_MS);

    const items: AlertItem[] = [
      ...lowStock.map<AlertItem>((w) => ({
        id: `ls-${w.id}`,
        kind: 'LOW_STOCK',
        title: `${w.brand} ${w.model}`,
        detail: `${w.stock} left (threshold ${w.lowStockThreshold}) • ${w.sku}`,
        severity: w.stock === 0 ? 'high' : w.stock <= w.lowStockThreshold / 2 ? 'high' : 'medium',
        href: `/inventory?q=${encodeURIComponent(w.sku)}`,
        ts: w.updatedAt
      })),
      ...overdueDebtors.map<AlertItem>((d) => {
        const idle = Math.floor((now - d.lastActivity) / DAY_MS);
        return {
          id: `od-${d.id}`,
          kind: 'OVERDUE_DEBTOR',
          title: d.name,
          detail:
            d.balance >= d.creditLimit * 0.9
              ? `${Math.round((d.balance / d.creditLimit) * 100)}% of credit limit used • LKR ${Math.round(d.balance).toLocaleString()}`
              : `No settlement for ${idle} days • LKR ${Math.round(d.balance).toLocaleString()} due`,
          severity: 'high',
          href: `/ledgers/debtors?q=${encodeURIComponent(d.name)}`,
          ts: d.lastActivity
        };
      }),
      ...upcomingDues.map<AlertItem>((c) => {
        const days = daysUntil(c.dueDate);
        return {
          id: `cd-${c.id}`,
          kind: 'CREDITOR_DUE',
          title: c.name,
          detail: `${days < 0 ? `OVERDUE by ${-days} day(s)` : days === 0 ? 'Due TODAY' : `Due in ${days} day(s)`} • LKR ${Math.round(c.balance).toLocaleString()}`,
          severity: days <= 2 ? 'high' : 'medium',
          href: `/ledgers/creditors?q=${encodeURIComponent(c.name)}`,
          ts: now - days * DAY_MS
        };
      }),
      ...recentReturns.map<AlertItem>((r) => ({
        id: `rt-${r.id}`,
        kind: 'RETURN',
        title: `${r.creditNoteNo} — ${r.partyName}`,
        detail: `${r.items.reduce((s, i) => s + i.qty, 0)} pcs returned against ${r.originalInvoiceNo} • LKR ${Math.round(r.totalCreditNote).toLocaleString()}`,
        severity: 'low',
        href: `/returns?q=${encodeURIComponent(r.originalInvoiceNo)}`,
        ts: r.createdAt
      }))
    ];
    return { lowStock, overdueDebtors, upcomingDues, recentReturns, items };
  }, [lists, data.settings.debtorCreditDays]);
}

