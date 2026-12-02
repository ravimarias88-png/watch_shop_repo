'use client';
// POS catalogue: full-bleed watch cards priced at the active tier.
import React, { useEffect, useState } from 'react';
import { PackageSearch } from 'lucide-react';
import type { SaleMode, WatchItem } from '@/lib/types';
import { WatchCard, GlassBadge } from '@/components/ui/WatchCard';
import { EmptyState } from '@/components/ui/primitives';
import { tierPrice, isLowStock } from '@/lib/pricing';
import { cn, formatLKR } from '@/lib/format';

const PAGE = 48;

export function CatalogGrid({
  watches,
  mode,
  inCart,
  onAdd,
  resetKey
}: {
  watches: WatchItem[];
  mode: SaleMode;
  inCart: Record<string, number>;
  onAdd: (w: WatchItem) => void;
  resetKey: string;
}) {
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [resetKey]);

  if (!watches.length) {
    return <EmptyState icon={PackageSearch} title="No watches match this search" hint="Try a brand, model, SKU or barcode — or clear the category filter." />;
  }

  const visible = watches.slice(0, limit);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {visible.map((w) => {
          const out = w.stock <= 0;
          const low = !out && isLowStock(w);
          const qtyInCart = inCart[w.id] || 0;
          const stockBadge = out ? (
            <GlassBadge tone="rose">Out of stock</GlassBadge>
          ) : (
            <GlassBadge tone={low ? 'rose' : 'slate'}>{low ? `Low: ${w.stock}` : `Stock: ${w.stock}`}</GlassBadge>
          );
          return (
            <WatchCard
              key={w.id}
              watch={w}
              as={out ? 'div' : 'button'}
              onClick={out ? undefined : () => onAdd(w)}
              title={out ? `${w.brand} ${w.model} is out of stock` : `Add ${w.brand} ${w.model} to bill`}
              className={cn(out && 'opacity-60 grayscale cursor-not-allowed', qtyInCart > 0 && 'ring-2 ring-amber-400 border-amber-400')}
              topRight={
                <span className="flex items-center gap-1">
                  {qtyInCart > 0 && <GlassBadge tone="amber">In bill ×{qtyInCart}</GlassBadge>}
                  {stockBadge}
                </span>
              }
            >
              <h4 className="text-xs font-bold leading-snug line-clamp-1 group-hover:text-amber-700 transition">{w.model}</h4>
              <p className="text-[10px] text-slate-500 mt-0.5 font-mono truncate">
                {w.sku} • {w.barcode}
              </p>
              <div className="mt-1.5 pt-1.5 border-t border-slate-200/80 flex items-center justify-between gap-1">
                <div>
                  <span className="text-[9px] uppercase tracking-wider text-amber-700 block font-bold">{mode} PRICE</span>
                  <span className="text-xs font-black text-emerald-700">{formatLKR(tierPrice(w, mode))}</span>
                </div>
                <span
                  className={cn(
                    'px-2 py-1 rounded-lg border font-extrabold text-[10px]',
                    out ? 'bg-slate-100 border-slate-200 text-slate-500' : 'bg-amber-50 border-amber-200 text-amber-800'
                  )}
                  aria-hidden
                >
                  {out ? 'Unavailable' : '+ Add to Bill'}
                </span>
              </div>
            </WatchCard>
          );
        })}
      </div>
      {watches.length > limit && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs"
          >
            Show more watches ({watches.length - limit} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
