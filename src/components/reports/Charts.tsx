'use client';
// Lightweight div-based report visuals (light theme, print friendly).
import React, { useMemo } from 'react';
import { cn, formatLKR } from '@/lib/format';
import { Card } from '@/components/ui/primitives';
import type { DailyPoint, ShareSlice } from './engine';

const SHARE_COLORS = ['bg-emerald-500', 'bg-amber-500', 'bg-sky-500', 'bg-rose-500', 'bg-slate-400'];

export function ShareBar({ title, slices, className }: { title: string; slices: ShareSlice[]; className?: string }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  return (
    <Card className={cn('p-4 break-inside-avoid', className)}>
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-slate-900">{title}</h4>
        <span className="text-[11px] font-semibold text-slate-500">{formatLKR(total)}</span>
      </div>
      <div className="mt-3 flex h-3 w-full rounded-full overflow-hidden bg-slate-100" role="img" aria-label={`${title}: ${slices.map((s) => `${s.label} ${s.pct.toFixed(1)}%`).join(', ')}`}>
        {slices
          .filter((s) => s.value > 0)
          .map((s) => (
            <div key={s.label} className={cn('h-full', SHARE_COLORS[slices.indexOf(s) % SHARE_COLORS.length])} style={{ width: `${s.pct}%` }} title={`${s.label}: ${s.pct.toFixed(1)}%`} />
          ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-600 min-w-0">
              <span className={cn('w-2 h-2 rounded-full shrink-0', SHARE_COLORS[i % SHARE_COLORS.length])} />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="font-bold text-slate-900 tabular-nums">{s.pct.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function DailyBars({ points, className }: { points: DailyPoint[]; className?: string }) {
  const { max, shown } = useMemo(() => {
    const shown = points.slice(-62);
    const max = shown.reduce((m, p) => Math.max(m, p.revenue, p.expenses, Math.abs(p.netProfit)), 0);
    return { max, shown };
  }, [points]);

  return (
    <Card className={cn('p-4 break-inside-avoid', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900">Daily Revenue vs Expenses</h4>
        <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-amber-500" /> Net revenue</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-rose-400" /> Expenses</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-500" /> Net profit</span>
        </div>
      </div>
      {max <= 0 ? (
        <p className="text-xs text-slate-500 py-10 text-center">No revenue or expenses in this period.</p>
      ) : (
        <div className="mt-4 flex items-end gap-1 h-40 border-b border-slate-200" role="img" aria-label="Daily revenue, expense and profit bars">
          {shown.map((p) => (
            <div key={p.date} className="group relative flex-1 min-w-0 h-full flex items-end justify-center gap-px">
              <div className="w-full max-w-[14px] bg-amber-500 rounded-t-sm" style={{ height: `${(p.revenue / max) * 100}%` }} />
              <div className="w-full max-w-[14px] bg-rose-400 rounded-t-sm" style={{ height: `${(p.expenses / max) * 100}%` }} />
              <div className={cn('w-full max-w-[14px] rounded-t-sm', p.netProfit >= 0 ? 'bg-emerald-500' : 'bg-rose-600')} style={{ height: `${(Math.abs(p.netProfit) / max) * 100}%` }} />
              <div className="pointer-events-none absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block z-10 whitespace-nowrap bg-white border border-amber-200 shadow-lg rounded-lg px-2 py-1.5 text-[10px] text-slate-700 no-print">
                <p className="font-bold text-slate-900">{p.date}</p>
                <p>Revenue {formatLKR(p.revenue)}</p>
                <p>Expenses {formatLKR(p.expenses)}</p>
                <p className={p.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}>Net {formatLKR(p.netProfit)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {shown.length > 1 && (
        <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono">
          <span>{shown[0].date}</span>
          <span>{shown[shown.length - 1].date}</span>
        </div>
      )}
      {points.length > shown.length && <p className="text-[10px] text-slate-400 mt-1">Showing the last {shown.length} days of the range.</p>}
    </Card>
  );
}
