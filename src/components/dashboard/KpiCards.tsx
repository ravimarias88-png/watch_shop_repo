'use client';
// Five live financial KPI cards (Today's Sales, Expenses, Net Cash Surplus,
// Debtors Receivable, Creditors Payable).
import React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowUpRight, Banknote, CalendarClock, TrendingDown, TrendingUp, UserCheck, Wallet } from 'lucide-react';
import { StatCard } from '@/components/ui/primitives';
import { cn, formatLKR } from '@/lib/format';
import type { DashboardStats } from './useDashboardStats';

function dueText(days: number) {
  if (days < 0) return `Overdue by ${-days} day${days === -1 ? '' : 's'}`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

export function KpiCards({
  stats,
  canDebtors,
  canCreditors,
  mobile = false
}: {
  stats: DashboardStats;
  canDebtors: boolean;
  canCreditors: boolean;
  mobile?: boolean;
}) {
  const {
    sales,
    wholesale,
    retail,
    bills,
    wholesaleBills,
    retailBills,
    creditNotesToday,
    expenses,
    expenseCount,
    topExpenseCategory,
    net,
    receivable,
    debtorsWithBalance,
    debtorCount,
    overdueDebtors,
    payable,
    creditorsWithBalance,
    creditorCount,
    nextDue
  } = stats;
  const margin = sales > 0 ? (net / sales) * 100 : 0;
  const wsPct = sales > 0 ? (wholesale / sales) * 100 : 0;

  const debtorsFooter = (
    <span className="flex items-center gap-1 font-semibold text-amber-700">
      {debtorsWithBalance}/{debtorCount} Wholesale Buyers owing
      {canDebtors && <ArrowUpRight className="w-3 h-3" />}
    </span>
  );
  const creditorsFooter = (
    <span className="flex items-center gap-1 font-semibold text-slate-600">
      {creditorsWithBalance}/{creditorCount} Watch Suppliers
      {canCreditors && <ArrowUpRight className="w-3 h-3" />}
    </span>
  );

  return (
    <div className={cn('grid', mobile ? 'grid-cols-1 gap-3' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4')}>
      <StatCard
        label="Today's Sales (3 Counters)"
        icon={TrendingUp}
        tone="slate"
        value={formatLKR(sales)}
        className={cn(!mobile && 'sm:col-span-2 xl:col-span-1')}
        footer={
          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full overflow-hidden bg-amber-100 flex" aria-hidden>
              <div className="h-full bg-emerald-600" style={{ width: `${sales > 0 ? wsPct : 0}%` }} />
              <div className="h-full bg-amber-500 flex-1" style={{ opacity: sales > 0 ? 1 : 0 }} />
            </div>
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="text-emerald-700" title={`${wholesaleBills} wholesale bill(s)`}>
                W/S: {formatLKR(wholesale)}
              </span>
              <span className="text-amber-700" title={`${retailBills} retail bill(s)`}>
                Retail: {formatLKR(retail)}
              </span>
            </div>
            <p className="text-slate-500">
              {bills} bill{bills === 1 ? '' : 's'} today
              {creditNotesToday > 0 && <span className="text-rose-600"> • Credit notes {formatLKR(creditNotesToday)}</span>}
            </p>
          </div>
        }
      />

      <StatCard
        label="Today's Expenses"
        icon={TrendingDown}
        tone="slate"
        value={formatLKR(expenses)}
        footer={
          <p className="text-slate-500">
            {expenseCount > 0 ? (
              <>
                {expenseCount} entr{expenseCount === 1 ? 'y' : 'ies'}
                {topExpenseCategory && <> • Top: {topExpenseCategory}</>}
              </>
            ) : (
              'No expenses recorded today'
            )}
          </p>
        }
      />

      <StatCard
        label="Net Cash Surplus"
        icon={Banknote}
        tone={net < 0 ? 'rose' : 'emerald'}
        value={formatLKR(net)}
        footer={
          <p className={cn('font-medium', net < 0 ? 'text-rose-600' : 'text-emerald-700')}>
            {net < 0 ? 'Expenses exceed sales today' : sales > 0 ? `Positive daily margin • ${margin.toFixed(0)}% of sales` : 'Sales − Expenses (live)'}
          </p>
        }
      />

      <StatCard
        label="Debtors Receivable"
        icon={UserCheck}
        tone="amber"
        value={formatLKR(receivable)}
        footer={
          <div className="space-y-1">
            {canDebtors ? (
              <Link href="/ledgers/debtors" className="hover:underline inline-block">
                {debtorsFooter}
              </Link>
            ) : (
              debtorsFooter
            )}
            {overdueDebtors > 0 && (
              <p className="flex items-center gap-1 text-rose-600 font-semibold">
                <AlertTriangle className="w-3 h-3" /> {overdueDebtors} overdue / near limit
              </p>
            )}
          </div>
        }
      />

      <StatCard
        label="Creditors Payable"
        icon={Wallet}
        tone="rose"
        value={formatLKR(payable)}
        footer={
          <div className="space-y-1">
            {canCreditors ? (
              <Link href="/ledgers/creditors" className="hover:text-slate-900 inline-block">
                {creditorsFooter}
              </Link>
            ) : (
              creditorsFooter
            )}
            {nextDue ? (
              <p
                className={cn(
                  'flex items-start gap-1 font-semibold',
                  nextDue.days <= 2 ? 'text-rose-600' : nextDue.days <= 7 ? 'text-amber-700' : 'text-slate-500'
                )}
                title={`${nextDue.creditor.name} • ${formatLKR(nextDue.creditor.balance)} due ${nextDue.creditor.dueDate}`}
              >
                <CalendarClock className="w-3 h-3 mt-px shrink-0" />
                <span className="min-w-0 truncate">
                  {dueText(nextDue.days)}: {nextDue.creditor.name}
                </span>
              </p>
            ) : (
              <p className="text-slate-500">No upcoming supplier dues</p>
            )}
          </div>
        }
      />
    </div>
  );
}
