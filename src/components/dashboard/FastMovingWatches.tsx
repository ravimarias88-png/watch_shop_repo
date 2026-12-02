'use client';
// Fast-Moving & Top-Selling Watches showcase — rolling 30-day units, full-bleed
// image cards; clicking a card drops it straight into the active POS bill.
import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Flame } from 'lucide-react';
import { Card, EmptyState } from '@/components/ui/primitives';
import { DualPrice, GlassBadge, WatchCard } from '@/components/ui/WatchCard';
import { usePos } from '@/lib/pos/PosProvider';
import { isLowStock } from '@/lib/pricing';
import { cn } from '@/lib/format';
import type { WatchItem } from '@/lib/types';
import type { FastMover } from './useDashboardStats';

export function FastMovingWatches({ movers, canPos, mobile = false }: { movers: FastMover[]; canPos: boolean; mobile?: boolean }) {
  const router = useRouter();
  const { addItem } = usePos();

  const sendToPos = (w: WatchItem) => {
    if (!canPos) return;
    if (addItem(w)) router.push('/pos');
  };

  return (
    <Card className={cn(mobile ? 'p-3' : 'p-5')}>
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-600 shrink-0" /> Fast-Moving &amp; Top-Selling Watches
          </h3>
          <p className="text-xs text-slate-500">
            30-day top performers across Wholesale &amp; Retail{canPos && !mobile ? ' • click a card to add it to the POS bill' : ''}
          </p>
        </div>
        {canPos && (
          <button
            type="button"
            onClick={() => router.push('/pos')}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 shrink-0"
          >
            Open POS <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {movers.length === 0 ? (
        <EmptyState icon={Flame} title="No sales in the last 30 days yet" hint="Top sellers appear here automatically as counters bill watches." />
      ) : (
        <div className={cn('grid', mobile ? 'grid-cols-1 gap-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4')}>
          {movers.map(({ watch, units, rank }) => {
            const low = isLowStock(watch);
            return (
              <WatchCard
                key={watch.id}
                watch={watch}
                as={canPos ? 'button' : 'div'}
                onClick={canPos ? () => sendToPos(watch) : undefined}
                heightClass={mobile ? 'h-60' : 'h-64'}
                title={canPos ? `Add ${watch.brand} ${watch.model} to the active POS bill` : `${watch.brand} ${watch.model}`}
                topLeft={
                  <GlassBadge>
                    #{rank} • {watch.brand}
                  </GlassBadge>
                }
                topRight={<GlassBadge tone="emerald">{units} Sold / 30d</GlassBadge>}
              >
                <h4 className="text-xs font-bold leading-snug line-clamp-1">{watch.model}</h4>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  SKU: <span className="font-mono">{watch.sku}</span> • Stock:{' '}
                  <span className={cn(low ? 'text-rose-600 font-bold' : 'text-slate-600 font-semibold')}>
                    {watch.stock} pcs{low ? ' (low)' : ''}
                  </span>
                </p>
                <DualPrice watch={watch} />
              </WatchCard>
            );
          })}
        </div>
      )}
    </Card>
  );
}
