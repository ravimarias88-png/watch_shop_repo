'use client';
// One cart line: thumbnail, qty stepper, line discount, optional price override.
import React from 'react';
import { Minus, Plus, Trash2, AlertTriangle } from 'lucide-react';
import type { CartLine, SaleMode, WatchItem } from '@/lib/types';
import { WatchImage } from '@/components/ui/primitives';
import { lineNet, tierPrice, unitPriceForLine } from '@/lib/pricing';
import { cn, formatLKR } from '@/lib/format';

const smallInput =
  'w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-right text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-500 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed';

const toAmount = (raw: string) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function CartLineRow({
  line,
  watch,
  mode,
  canDiscount,
  canOverride,
  onQty,
  onUpdate,
  onRemove,
  disabled
}: {
  line: CartLine;
  watch: WatchItem | undefined;
  mode: SaleMode;
  canDiscount: boolean;
  canOverride: boolean;
  onQty: (qty: number) => void;
  onUpdate: (patch: Partial<CartLine>) => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  if (!watch) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-rose-700 font-semibold">
          <AlertTriangle className="w-4 h-4" aria-hidden /> This watch was removed from inventory.
        </span>
        <button type="button" onClick={onRemove} className="text-rose-600 hover:text-rose-800 p-1" aria-label="Remove unavailable line">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const unit = unitPriceForLine(line, watch, mode);
  const tier = tierPrice(watch, mode);
  const overridden = unit !== tier;
  const net = lineNet(line, watch, mode);
  const maxDiscount = unit * line.qty;
  const name = `${watch.brand} — ${watch.model}`;
  const atMax = line.qty >= watch.stock;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <WatchImage src={watch.imageUrl} alt={watch.model} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold text-slate-900 truncate" title={name}>
              {name}
            </p>
            <p className="text-[11px] text-slate-500">
              <span className={cn(overridden && 'text-amber-700 font-bold')}>{formatLKR(unit)}</span> × {line.qty} pcs
              {overridden && <span className="ml-1 line-through text-slate-400">{formatLKR(tier)}</span>}
              <span className="ml-1.5 font-mono text-[10px] text-slate-400">{watch.sku}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 disabled:opacity-40"
          aria-label={`Remove ${name}`}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-2 pt-2 border-t border-slate-200">
        <div>
          <span className="text-[10px] text-slate-500 font-semibold block mb-0.5">Qty</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onQty(line.qty - 1)}
              disabled={disabled || line.qty <= 1}
              className="w-6 h-6 rounded bg-white border border-slate-300 text-slate-800 font-bold flex items-center justify-center disabled:opacity-40"
              aria-label={`Decrease quantity of ${name}`}
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-7 text-center font-bold text-slate-900" aria-live="polite">
              {line.qty}
            </span>
            <button
              type="button"
              onClick={() => onQty(line.qty + 1)}
              disabled={disabled || atMax}
              title={atMax ? `Only ${watch.stock} pcs in stock` : undefined}
              className="w-6 h-6 rounded bg-white border border-slate-300 text-slate-800 font-bold flex items-center justify-center disabled:opacity-40"
              aria-label={`Increase quantity of ${name}`}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        <label className="w-24">
          <span className="text-[10px] text-slate-500 font-semibold block mb-0.5">Line Disc. (LKR)</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={maxDiscount}
            step={50}
            value={line.itemDiscount || ''}
            placeholder="0"
            disabled={disabled || !canDiscount}
            title={canDiscount ? undefined : 'Discounts are not enabled for your profile'}
            onChange={(e) => onUpdate({ itemDiscount: Math.min(toAmount(e.target.value), maxDiscount) })}
            className={smallInput}
          />
        </label>

        {canOverride && (
          <label className="w-24">
            <span className="text-[10px] text-slate-500 font-semibold block mb-0.5">Unit Override</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={50}
              value={line.unitPriceOverride ?? ''}
              placeholder={String(tier)}
              disabled={disabled}
              onChange={(e) => {
                const v = toAmount(e.target.value);
                onUpdate({ unitPriceOverride: v > 0 ? v : null });
              }}
              className={cn(smallInput, overridden && 'border-amber-400 bg-amber-50')}
            />
          </label>
        )}

        <div className="text-right ml-auto">
          <span className="text-[10px] text-slate-500 font-semibold block mb-0.5">Line Net</span>
          <span className="font-extrabold text-amber-700">{formatLKR(net)}</span>
        </div>
      </div>
      {canOverride && overridden && unit < watch.costPrice && (
        <p className="text-[10px] font-semibold text-rose-600 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" aria-hidden /> Unit price is below import cost.
        </p>
      )}
    </div>
  );
}
