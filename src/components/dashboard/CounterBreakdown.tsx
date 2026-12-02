'use client';
// 3-Cashier Counter live sales breakdown (desktop list + swipeable phone strip).
import React from 'react';
import { Store } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { cn, formatLKR } from '@/lib/format';
import type { CounterStat } from './useDashboardStats';

const counterNo = (label: string, i: number) => {
  const m = label.match(/(\d{1,2})/);
  return m ? m[1].padStart(2, '0') : String(i + 1).padStart(2, '0');
};
const counterName = (label: string) => label.split(' - ').slice(1).join(' - ') || label;

function ShareBar({ c }: { c: CounterStat }) {
  const wsPct = c.amount > 0 ? (c.wholesale / c.amount) * c.share : 0;
  const rtPct = c.amount > 0 ? (c.retail / c.amount) * c.share : 0;
  return (
    <div
      className="h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden flex"
      role="img"
      aria-label={`${c.share.toFixed(0)}% of today's sales`}
    >
      <div className="h-full bg-emerald-600 transition-all duration-500" style={{ width: `${wsPct}%` }} />
      <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${rtPct}%` }} />
    </div>
  );
}

export function CounterBreakdown({ counters, activeCounter }: { counters: CounterStat[]; activeCounter: string }) {
  const total = counters.reduce((s, c) => s + c.amount, 0);
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Store className="w-4 h-4 text-amber-600" /> {counters.length}-Cashier Counter Live Sales
        </h3>
        <span className="text-[11px] font-bold text-slate-500">{formatLKR(total)}</span>
      </div>
      <ul className="space-y-2">
        {counters.map((c, i) => (
          <li
            key={c.counter}
            className={cn(
              'bg-slate-50 border px-3 py-2 rounded-xl text-xs space-y-1.5',
              c.counter === activeCounter ? 'border-amber-300 bg-amber-50/60' : 'border-slate-200/80'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800 truncate flex items-center gap-1.5 min-w-0">
                <span className="shrink-0 w-6 h-6 rounded-lg bg-white border border-slate-200 text-[10px] font-extrabold text-amber-700 flex items-center justify-center">
                  {counterNo(c.counter, i)}
                </span>
                <span className="truncate">{c.counter}</span>
                {c.counter === activeCounter && <span className="shrink-0 text-[9px] font-bold text-amber-700">(this terminal)</span>}
              </span>
              <span className="font-bold text-emerald-700 shrink-0">{formatLKR(c.amount)}</span>
            </div>
            <ShareBar c={c} />
            <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
              <span>
                {c.bills} bill{c.bills === 1 ? '' : 's'}
                {c.bills > 0 && <> • avg {formatLKR(c.amount / c.bills)}</>}
              </span>
              <span>{c.share.toFixed(0)}% share</span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Horizontally swipeable (snap-x) counter summary for the owner phone view. */
export function CounterSwipe({ counters }: { counters: CounterStat[] }) {
  return (
    <section aria-label="Live counter sales">
      <div className="flex items-center justify-between mb-2 px-0.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">Live Counter Sales</h3>
        <span className="text-[10px] font-semibold text-slate-400">Swipe →</span>
      </div>
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-1 px-1 [scrollbar-width:none]">
        {counters.map((c, i) => (
          <div key={c.counter} className="snap-start shrink-0 w-[78%] bg-white border border-slate-200 rounded-2xl p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-extrabold text-amber-800">
                Cashier {counterNo(c.counter, i)}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">{c.share.toFixed(0)}%</span>
            </div>
            <p className="text-[11px] font-semibold text-slate-600 truncate">{counterName(c.counter)}</p>
            <p className="text-lg font-extrabold text-emerald-700">{formatLKR(c.amount)}</p>
            <ShareBar c={c} />
            <p className="text-[10px] text-slate-500">
              {c.bills} bill{c.bills === 1 ? '' : 's'} • W/S {formatLKR(c.wholesale)} • Retail {formatLKR(c.retail)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
