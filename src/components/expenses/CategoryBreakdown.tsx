'use client';
// Per-category expense breakdown — clickable chips with share bars that double
// as the category filter.
import React from 'react';
import { PieChart } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { cn, formatLKR } from '@/lib/format';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/lib/types';
import { CATEGORY_STYLE, type CategoryFilter } from './expenseUtils';

export interface CategoryTotal {
  category: ExpenseCategory;
  amount: number;
  count: number;
}

export function CategoryBreakdown({
  totals,
  scopeLabel,
  selected,
  onSelect
}: {
  totals: Record<ExpenseCategory, CategoryTotal>;
  scopeLabel: string;
  selected: CategoryFilter;
  onSelect: (c: CategoryFilter) => void;
}) {
  const rows = EXPENSE_CATEGORIES.map((c) => totals[c]).sort((a, b) => b.amount - a.amount);
  const grand = rows.reduce((s, r) => s + r.amount, 0);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <PieChart className="w-4 h-4 text-amber-600" /> Category Breakdown
        </h4>
        <span className="text-[11px] font-semibold text-slate-500">
          {scopeLabel} • {formatLKR(grand)}
        </span>
      </div>

      {/* Stacked share bar */}
      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex mb-3" role="img" aria-label="Expense share by category">
        {grand > 0 &&
          rows.map((r) =>
            r.amount > 0 ? (
              <div
                key={r.category}
                className={cn('h-full transition-all duration-500', CATEGORY_STYLE[r.category].bar)}
                style={{ width: `${(r.amount / grand) * 100}%` }}
                title={`${r.category}: ${formatLKR(r.amount)}`}
              />
            ) : null
          )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
        {rows.map((r) => {
          const active = selected === r.category;
          const share = grand > 0 ? (r.amount / grand) * 100 : 0;
          return (
            <button
              key={r.category}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? 'ALL' : r.category)}
              className={cn(
                'text-left rounded-xl border px-3 py-2 transition',
                active ? 'border-amber-400 bg-amber-50 ring-1 ring-amber-300' : 'border-slate-200 bg-slate-50 hover:border-amber-300 hover:bg-white'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 min-w-0">
                  <span className={cn('w-2 h-2 rounded-full shrink-0', CATEGORY_STYLE[r.category].dot)} aria-hidden />
                  <span className="truncate">{r.category}</span>
                </span>
                <span className="text-[10px] font-bold text-slate-500 shrink-0">{share.toFixed(0)}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden" aria-hidden>
                <div className={cn('h-full rounded-full transition-all duration-500', CATEGORY_STYLE[r.category].bar)} style={{ width: `${share}%` }} />
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px]">
                <span className="font-extrabold text-rose-600">{formatLKR(r.amount)}</span>
                <span className="text-slate-500">
                  {r.count} entr{r.count === 1 ? 'y' : 'ies'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
