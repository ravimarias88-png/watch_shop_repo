'use client';
// ============================================================================
// Shop Expenses module — quick entry form, live category breakdown and the
// filterable operational expense ledger (real-time via useTenant listeners).
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, CalendarDays, CalendarRange, Info, Receipt } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Card } from '@/components/ui/primitives';
import { cn, downloadCSV, formatDateTime, formatLKR, toDateKey } from '@/lib/format';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/lib/types';
import { useDayStart } from '@/components/dashboard/useDashboardStats';
import { ExpenseForm } from './ExpenseForm';
import { ExpenseLedger } from './ExpenseLedger';
import { CategoryBreakdown, type CategoryTotal } from './CategoryBreakdown';
import { RANGE_LABELS, inBounds, matchesSearch, rangeBounds, sumAmount, type CategoryFilter, type ExpenseRange } from './expenseUtils';

const isRange = (v: string | null): v is ExpenseRange => !!v && Object.prototype.hasOwnProperty.call(RANGE_LABELS, v);
const isCategory = (v: string | null): v is ExpenseCategory => !!v && (EXPENSE_CATEGORIES as string[]).includes(v);

function PeriodCard({
  label,
  amount,
  count,
  icon: Icon,
  active,
  onClick
}: {
  label: string;
  amount: number;
  count: number;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'text-left bg-white border rounded-2xl p-4 shadow-sm transition',
        active ? 'border-amber-400 ring-1 ring-amber-300' : 'border-slate-200 hover:border-amber-300'
      )}
    >
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>{label}</span>
        <Icon className="w-4 h-4 text-rose-600" />
      </div>
      <p className="text-xl font-extrabold text-rose-600 mt-2">{formatLKR(amount)}</p>
      <p className="mt-2 text-[11px] text-slate-500">
        {count} entr{count === 1 ? 'y' : 'ies'}
      </p>
    </button>
  );
}

export function ExpensesView() {
  const { lists, perms } = useTenant();
  const { toast } = useToast();
  const params = useSearchParams();
  const dayStart = useDayStart();
  const todayKey = useMemo(() => toDateKey(dayStart), [dayStart]);

  const urlQ = params.get('q') || '';
  const [search, setSearch] = useState(urlQ);
  const [category, setCategory] = useState<CategoryFilter>(() => (isCategory(params.get('category')) ? (params.get('category') as ExpenseCategory) : 'ALL'));
  const [range, setRange] = useState<ExpenseRange>(() => {
    const r = params.get('range');
    if (isRange(r)) return r;
    return urlQ ? 'ALL' : 'MONTH';
  });

  // Follow new ?q= deep links (Ctrl+K palette / alerts) while already on the page
  const lastQ = useRef(urlQ);
  useEffect(() => {
    if (urlQ !== lastQ.current) {
      lastQ.current = urlQ;
      setSearch(urlQ);
      if (urlQ) setRange('ALL');
    }
  }, [urlQ]);

  // ---- Period totals (independent of filters) -------------------------------
  const periods = useMemo(() => {
    const out = {} as Record<Exclude<ExpenseRange, 'ALL'>, { amount: number; count: number }>;
    (['TODAY', 'WEEK', 'MONTH'] as const).forEach((r) => {
      const b = rangeBounds(r, dayStart);
      const rows = lists.expenses.filter((e) => inBounds(e, b));
      out[r] = { amount: sumAmount(rows), count: rows.length };
    });
    return out;
  }, [lists.expenses, dayStart]);

  // ---- Filtered ledger -----------------------------------------------------
  const { scoped, filtered, catTotals } = useMemo(() => {
    const b = rangeBounds(range, dayStart);
    const q = search.trim();
    const scopedRows = lists.expenses.filter((e) => inBounds(e, b) && matchesSearch(e, q));
    const totals = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, { category: c, amount: 0, count: 0 }])) as Record<ExpenseCategory, CategoryTotal>;
    scopedRows.forEach((e) => {
      const t = totals[e.category];
      if (t) {
        t.amount += e.amount;
        t.count += 1;
      }
    });
    const rows = (category === 'ALL' ? scopedRows : scopedRows.filter((e) => e.category === category))
      .slice()
      .sort((a, b2) => b2.date.localeCompare(a.date) || b2.createdAt - a.createdAt);
    return { scoped: scopedRows, filtered: rows, catTotals: totals };
  }, [lists.expenses, range, dayStart, search, category]);

  // ---- Today's net cash impact (owner / dashboard users only) -----------------
  const showNet = perms.isOwner || !!perms.modules.dashboard;
  const todaySales = useMemo(() => {
    let s = 0;
    for (const inv of lists.invoices) {
      if (inv.createdAt < dayStart) break; // newest-first
      s += inv.grandTotal;
    }
    return s;
  }, [lists.invoices, dayStart]);
  const todayNet = todaySales - periods.TODAY.amount;

  const exportCsv = () => {
    if (!filtered.length) return;
    const rows: Array<Array<string | number>> = filtered.map((e) => [e.date, e.title, e.category, Math.round(e.amount * 100) / 100, e.recordedBy, formatDateTime(e.createdAt)]);
    rows.push(['', 'TOTAL', category === 'ALL' ? 'All categories' : category, Math.round(sumAmount(filtered) * 100) / 100, '', '']);
    const slug = `${RANGE_LABELS[range]}${category === 'ALL' ? '' : `-${category}`}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCSV(`capital-watch-expenses-${slug}-${todayKey}.csv`, ['Date', 'Description', 'Category', 'Amount (LKR)', 'Recorded By', 'Recorded At'], rows);
    toast(`Exported ${filtered.length} expense entr${filtered.length === 1 ? 'y' : 'ies'} to CSV`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <PeriodCard label="Today's Expenses" amount={periods.TODAY.amount} count={periods.TODAY.count} icon={Receipt} active={range === 'TODAY'} onClick={() => setRange('TODAY')} />
        <PeriodCard label="This Week" amount={periods.WEEK.amount} count={periods.WEEK.count} icon={CalendarRange} active={range === 'WEEK'} onClick={() => setRange('WEEK')} />
        <PeriodCard label="This Month" amount={periods.MONTH.amount} count={periods.MONTH.count} icon={CalendarDays} active={range === 'MONTH'} onClick={() => setRange('MONTH')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <ExpenseForm todayKey={todayKey} />

          <Card className="p-4 bg-amber-50/70 border-amber-200">
            <div className="flex items-start gap-2.5 text-[11px] text-slate-700 leading-relaxed">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden />
              <div className="space-y-2 min-w-0">
                <p>
                  Recorded expenses automatically reduce <strong>Today&apos;s Net Cash Surplus</strong> on the Live Dashboard and the{' '}
                  <strong>Daily / Weekly / Monthly P&amp;L</strong> reports — in real time across all counters.
                </p>
                {showNet && (
                  <div className="rounded-xl bg-white border border-amber-200 px-3 py-2 space-y-0.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Today&apos;s sales</span>
                      <span className="font-bold text-slate-900">{formatLKR(todaySales)}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">− Today&apos;s expenses</span>
                      <span className="font-bold text-rose-600">{formatLKR(periods.TODAY.amount)}</span>
                    </div>
                    <div className="flex justify-between gap-2 pt-1 border-t border-slate-100">
                      <span className="font-semibold text-slate-700">Net Cash Surplus</span>
                      <span className={cn('font-extrabold', todayNet < 0 ? 'text-rose-600' : 'text-emerald-700')}>{formatLKR(todayNet)}</span>
                    </div>
                    {perms.modules.dashboard && (
                      <Link href="/dashboard" className="pt-1 text-amber-700 font-bold hover:underline inline-flex items-center gap-0.5">
                        Open Live Dashboard <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-8 space-y-5 min-w-0">
          <CategoryBreakdown
            totals={catTotals}
            scopeLabel={`${RANGE_LABELS[range]}${search.trim() ? ' • filtered' : ''} • ${scoped.length} entr${scoped.length === 1 ? 'y' : 'ies'}`}
            selected={category}
            onSelect={setCategory}
          />
          <ExpenseLedger
            rows={filtered}
            todayKey={todayKey}
            search={search}
            onSearch={setSearch}
            category={category}
            onCategory={setCategory}
            range={range}
            onRange={setRange}
            onExport={exportCsv}
          />
        </div>
      </div>
    </div>
  );
}
