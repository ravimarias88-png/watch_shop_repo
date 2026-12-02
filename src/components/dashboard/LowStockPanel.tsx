'use client';
// Low Stock Alerts panel — every SKU at or below its lowStockThreshold.
import React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/format';
import type { WatchItem } from '@/lib/types';

export function LowStockPanel({
  items,
  canOpenInventory,
  compact = false
}: {
  items: WatchItem[];
  canOpenInventory: boolean;
  compact?: boolean;
}) {
  const limit = compact ? 4 : items.length;
  const shown = items.slice(0, limit);
  const hidden = items.length - shown.length;

  return (
    <section aria-label="Low stock alerts" className={cn('bg-white border rounded-2xl p-4 shadow-sm', items.length ? 'border-rose-200' : 'border-emerald-200')}>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <h3
          className={cn(
            'text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5',
            items.length ? 'text-rose-700' : 'text-emerald-700'
          )}
        >
          {items.length ? <AlertTriangle className="w-4 h-4 text-rose-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
          Low Stock Alerts ({items.length})
        </h3>
        {canOpenInventory && items.length > 0 && (
          <Link href="/inventory?filter=low" className="text-[11px] font-bold text-rose-700 hover:text-rose-800 flex items-center gap-0.5 shrink-0">
            {hidden > 0 ? `View all ${items.length}` : 'Inventory'} <ArrowUpRight className="w-3 h-3" />
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-[11px] text-emerald-700 font-medium bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2">
          Every SKU is above its reorder threshold.
        </p>
      ) : (
        <ul className={cn('space-y-2', !compact && 'max-h-72 overflow-y-auto pr-1')}>
          {shown.map((w) => {
            const row = (
              <>
                <span className="min-w-0">
                  <span className="block font-semibold text-slate-800 truncate">
                    {w.brand} {w.model}
                  </span>
                  {!compact && (
                    <span className="block text-[10px] text-slate-500 truncate">
                      <span className="font-mono">{w.sku}</span> • threshold {w.lowStockThreshold}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0',
                    w.stock === 0 ? 'bg-rose-700 text-white' : 'bg-rose-600 text-white'
                  )}
                >
                  {w.stock === 0 ? 'Out of stock' : `${w.stock} left`}
                </span>
              </>
            );
            const cls = 'flex items-center justify-between gap-2 text-xs bg-rose-50/70 border border-rose-200/80 px-3 py-2 rounded-xl';
            return (
              <li key={w.id}>
                {canOpenInventory ? (
                  <Link href={`/inventory?q=${encodeURIComponent(w.sku)}`} className={cn(cls, 'hover:border-rose-300 hover:bg-rose-50 transition')}>
                    {row}
                  </Link>
                ) : (
                  <div className={cls}>{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {compact && hidden > 0 && <p className="text-[10px] text-slate-500 mt-2 text-center">+{hidden} more SKU{hidden === 1 ? '' : 's'} below threshold</p>}
    </section>
  );
}
