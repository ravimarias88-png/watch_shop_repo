'use client';
// Full-bleed inventory catalogue card with inline stock controls.
import React from 'react';
import { Minus, Pencil, Plus, SlidersHorizontal, Tag } from 'lucide-react';
import { DualPrice, GlassBadge, WatchCard } from '@/components/ui/WatchCard';
import { isLowStock } from '@/lib/pricing';
import { cn } from '@/lib/format';
import type { WatchItem } from '@/lib/types';

const iconBtn =
  'w-7 h-7 inline-flex items-center justify-center rounded-lg bg-white hover:bg-amber-50 border border-slate-200 text-slate-700 shadow-2xs transition disabled:opacity-40 disabled:cursor-not-allowed';

export const InventoryCard = React.memo(function InventoryCard({
  watch,
  sold30d,
  canAdjust,
  busy,
  onQuickAdjust,
  onAdjust,
  onEdit,
  onPrint
}: {
  watch: WatchItem;
  sold30d: number;
  canAdjust: boolean;
  busy: boolean;
  onQuickAdjust: (w: WatchItem, delta: 1 | -1) => void;
  onAdjust: (w: WatchItem) => void;
  onEdit: (w: WatchItem) => void;
  onPrint: (w: WatchItem) => void;
}) {
  const low = isLowStock(watch);
  const quarantine = watch.quarantineStock || 0;
  const name = `${watch.brand} ${watch.model}`;
  return (
    <WatchCard
      watch={watch}
      heightClass="h-72"
      topRight={
        <div className="flex flex-col items-end gap-1">
          <GlassBadge tone={low ? 'rose' : 'slate'}>{low ? `Low Stock: ${watch.stock}` : `In Stock: ${watch.stock}`}</GlassBadge>
          {quarantine > 0 && (
            <GlassBadge tone="rose">
              Quarantine: {quarantine}
            </GlassBadge>
          )}
        </div>
      }
    >
      <div className="@container space-y-1.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-xs font-bold leading-snug line-clamp-1" title={watch.model}>
              {watch.model}
            </h4>
            <span className="shrink-0 text-[9px] font-bold text-slate-500 uppercase" title="Units sold in the last 30 days">
              {sold30d} sold/30d
            </span>
          </div>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate" title={`${watch.sku} • ${watch.barcode}`}>
            {watch.sku} • {watch.barcode} • {watch.warrantyMonths}M Warranty
          </p>
        </div>

        <DualPrice watch={watch} />

        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          {canAdjust ? (
            <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-0.5" role="group" aria-label={`Quick stock adjust for ${name}`}>
              <button
                type="button"
                onClick={() => onQuickAdjust(watch, -1)}
                disabled={busy || watch.stock <= 0}
                className="w-6 h-6 inline-flex items-center justify-center rounded bg-white hover:bg-slate-50 text-slate-700 shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                title="Decrease stock by 1"
                aria-label={`Decrease stock of ${name} by 1`}
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className={cn('px-1.5 min-w-[1.75rem] text-center text-[11px] font-bold', low ? 'text-rose-700' : 'text-slate-800')} aria-live="polite">
                {watch.stock}
              </span>
              <button
                type="button"
                onClick={() => onQuickAdjust(watch, 1)}
                disabled={busy}
                className="w-6 h-6 inline-flex items-center justify-center rounded bg-white hover:bg-slate-50 text-slate-700 shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                title="Increase stock by 1"
                aria-label={`Increase stock of ${name} by 1`}
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <span className="text-[10px] font-semibold text-slate-500">Stock: {watch.stock} pcs</span>
          )}

          <div className="flex items-center gap-1">
            {canAdjust && (
              <button type="button" className={iconBtn} onClick={() => onAdjust(watch)} title="Audited stock adjustment" aria-label={`Adjust stock for ${name}`}>
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            )}
            <button type="button" className={iconBtn} onClick={() => onEdit(watch)} title="Edit SKU" aria-label={`Edit ${name}`}>
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onPrint(watch)}
              className="px-2 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] inline-flex items-center gap-1 shadow-2xs"
              aria-label={`Print barcode label for ${name}`}
            >
              <Tag className="w-3 h-3" />
              <span>
                <span className="hidden @min-[15.5rem]:inline">Print </span>Barcode
              </span>
            </button>
          </div>
        </div>
      </div>
    </WatchCard>
  );
});
