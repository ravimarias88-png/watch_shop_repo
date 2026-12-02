'use client';
// 7-day stacked Wholesale + Retail sales vs. Daily Expenses chart, built with
// plain divs (like the design) and scaled to the real weekly maximum.
import React from 'react';
import { BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { cn, formatLKR } from '@/lib/format';
import { compactAmount, type DashboardStats } from './useDashboardStats';

/** Round the axis maximum up to a "nice" value (1, 2, 2.5, 5 × 10ⁿ). */
function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

const pct = (v: number, max: number) => (max > 0 ? (v / max) * 100 : 0);

export function WeeklyChart({ stats, className }: { stats: Pick<DashboardStats, 'week' | 'weekMax' | 'weekTotals'>; className?: string }) {
  const { week, weekMax, weekTotals } = stats;
  const axisMax = niceMax(weekMax);
  const gridLines = [1, 0.75, 0.5, 0.25];
  const empty = weekMax <= 0;
  const summary = week
    .map((d) => `${d.fullLabel}: wholesale ${formatLKR(d.wholesale)}, retail ${formatLKR(d.retail)}, expenses ${formatLKR(d.expenses)}`)
    .join('; ');

  return (
    <Card className={cn('p-5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-600" /> Weekly Sales vs. Expenses Analysis
          </h3>
          <p className="text-xs text-slate-500">7-day Wholesale, Retail &amp; Expense trend</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold" aria-hidden>
          <span className="flex items-center gap-1 text-emerald-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> Wholesale
          </span>
          <span className="flex items-center gap-1 text-amber-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Retail
          </span>
          <span className="flex items-center gap-1 text-rose-600">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Expense
          </span>
        </div>
      </div>

      <div className="relative" role="img" aria-label={`Seven day sales versus expenses. ${summary}`}>
        {/* Gridlines + axis labels */}
        <div className="absolute inset-x-0 top-6 h-36 pointer-events-none" aria-hidden>
          {gridLines.map((g) => (
            <div key={g} className="absolute inset-x-0 border-t border-dashed border-slate-200" style={{ bottom: `${g * 100}%` }}>
              <span className="absolute -top-2 left-0 bg-white pr-1 text-[9px] font-semibold text-slate-400">{compactAmount(axisMax * g)}</span>
            </div>
          ))}
        </div>

        <div className="relative grid grid-cols-7 gap-1.5 sm:gap-2 items-end pt-6 pb-2 pl-7 border-b border-slate-200">
          {week.map((d) => {
            const ws = pct(d.wholesale, axisMax);
            const rt = pct(d.retail, axisMax);
            const ex = d.expenses > 0 ? Math.max(2, pct(d.expenses, axisMax)) : 0;
            const total = d.wholesale + d.retail;
            return (
              <div
                key={d.key}
                className={cn('flex flex-col items-center justify-end rounded-lg', d.isToday && 'bg-amber-50/80')}
                title={`${d.fullLabel}\nWholesale: ${formatLKR(d.wholesale)}\nRetail: ${formatLKR(d.retail)}\nExpenses: ${formatLKR(d.expenses)}\nNet: ${formatLKR(total - d.expenses)} • ${d.bills} bill(s)`}
              >
                <div className="w-full flex items-end justify-center gap-1 h-36">
                  <div className="w-3 sm:w-4 flex flex-col justify-end h-full">
                    {rt > 0 && (
                      <div
                        style={{ height: `${rt}%` }}
                        className={cn('w-full bg-amber-500 transition-all duration-500', 'rounded-t-xs')}
                        title={`Retail: ${formatLKR(d.retail)}`}
                      />
                    )}
                    {ws > 0 && (
                      <div
                        style={{ height: `${ws}%` }}
                        className={cn('w-full bg-emerald-600 transition-all duration-500', rt > 0 ? 'rounded-b-xs' : 'rounded-xs')}
                        title={`Wholesale: ${formatLKR(d.wholesale)}`}
                      />
                    )}
                  </div>
                  <div
                    style={{ height: `${ex}%` }}
                    className="w-1.5 sm:w-2 bg-rose-500 rounded-t-xs transition-all duration-500"
                    title={`Expenses: ${formatLKR(d.expenses)}`}
                  />
                </div>
                <span className={cn('text-[11px] mt-2 font-semibold', d.isToday ? 'text-amber-700' : 'text-slate-600')}>{d.label}</span>
                <span className="text-[9px] text-slate-400 font-medium">{total > 0 ? compactAmount(total) : '—'}</span>
              </div>
            );
          })}
        </div>
        {empty && (
          <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[11px] font-semibold text-slate-400">
            No sales or expenses in the last 7 days yet
          </p>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2">
          <dt className="font-semibold text-emerald-700">7-day Wholesale</dt>
          <dd className="font-extrabold text-emerald-800">{formatLKR(weekTotals.wholesale)}</dd>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2">
          <dt className="font-semibold text-amber-700">7-day Retail</dt>
          <dd className="font-extrabold text-amber-800">{formatLKR(weekTotals.retail)}</dd>
        </div>
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2">
          <dt className="font-semibold text-rose-600">7-day Expenses</dt>
          <dd className="font-extrabold text-rose-700">{formatLKR(weekTotals.expenses)}</dd>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
          <dt className="font-semibold text-slate-600">Net • {weekTotals.bills} bills</dt>
          <dd className={cn('font-extrabold', weekTotals.net < 0 ? 'text-rose-600' : 'text-slate-900')}>{formatLKR(weekTotals.net)}</dd>
        </div>
      </dl>
    </Card>
  );
}
