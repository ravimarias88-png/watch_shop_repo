'use client';
// Held bill tabs (Bill 1–4) for the active cashier counter.
import React from 'react';
import { MonitorSmartphone } from 'lucide-react';
import { usePos } from '@/lib/pos/PosProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { cn } from '@/lib/format';

export function BillTabs({ disabled }: { disabled?: boolean }) {
  const { bills, activeIndex, setActiveIndex } = usePos();
  const { activeCounter } = useUI();

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div role="tablist" aria-label="Held bills" className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto max-w-full">
        {bills.map((b, i) => {
          const active = i === activeIndex;
          const count = b.lines.length;
          return (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={disabled && !active}
              onClick={() => setActiveIndex(i)}
              className={cn(
                'shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition disabled:opacity-40',
                active ? 'bg-white text-slate-900 shadow-2xs border border-amber-300' : 'text-slate-600 hover:text-slate-900 border border-transparent'
              )}
              title={`${b.label} • ${b.mode === 'WHOLESALE' ? 'Wholesale' : 'Retail'} • ${count} line${count === 1 ? '' : 's'}`}
            >
              <span className={cn('w-1.5 h-1.5 rounded-full', b.mode === 'WHOLESALE' ? 'bg-emerald-500' : 'bg-amber-500')} aria-hidden />
              {b.label}
              <span
                className={cn(
                  'min-w-[18px] px-1 py-px rounded-full text-[9px] text-center',
                  count ? (active ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800') : 'bg-slate-200 text-slate-500'
                )}
                aria-label={`${count} lines`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-2xs">
        <MonitorSmartphone className="w-3.5 h-3.5 text-amber-600" aria-hidden />
        <span className="truncate max-w-[220px]" title={activeCounter}>
          {activeCounter}
        </span>
      </div>
    </div>
  );
}
