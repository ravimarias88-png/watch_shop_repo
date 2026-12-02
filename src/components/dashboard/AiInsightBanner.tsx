'use client';
// Optional AI Restock & Margin Intelligence banner (rendered only when
// settings.aiFeaturesEnabled === true). Deterministic on-device heuristics.
import React from 'react';
import Link from 'next/link';
import { PackagePlus, Sparkles } from 'lucide-react';
import type { DashboardInsight, RestockSuggestion } from '@/lib/ai/insights';
import { cn, formatLKR } from '@/lib/format';

const URGENCY_STYLE: Record<RestockSuggestion['urgency'], string> = {
  CRITICAL: 'bg-rose-600 text-white border-rose-600',
  HIGH: 'bg-amber-100 text-amber-900 border-amber-300',
  WATCH: 'bg-slate-100 text-slate-700 border-slate-200'
};

const coverLabel = (days: number) => (Number.isFinite(days) ? `${days < 10 ? days.toFixed(1) : Math.round(days)} days cover` : 'No recent sales');

export function AiInsightBanner({
  insight,
  mixScope,
  canOpenInventory,
  compact = false
}: {
  insight: DashboardInsight;
  /** Whether the revenue mix reflects today's bills or the full history fallback. */
  mixScope: 'today' | 'history';
  canOpenInventory: boolean;
  compact?: boolean;
}) {
  const { mix, restock, headline } = insight;
  const shown = compact ? restock.slice(0, 2) : restock;

  return (
    <section aria-label="AI Restock and Margin Intelligence" className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 space-y-3">
      <div className={cn('flex flex-col gap-3', !compact && 'sm:flex-row sm:items-center sm:justify-between')}>
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-amber-600 text-white shrink-0" aria-hidden>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">AI Restock &amp; Margin Intelligence</h3>
            <p className="text-xs text-slate-700 mt-1 leading-relaxed">{headline}</p>
          </div>
        </div>
        {canOpenInventory && restock.length > 0 && (
          <Link
            href="/inventory?filter=low"
            className={cn(
              'shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-2xs',
              compact && 'w-full'
            )}
          >
            <PackagePlus className="w-3.5 h-3.5" /> Restock Now
          </Link>
        )}
      </div>

      <div className={cn('grid gap-3', compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12')}>
        {/* Revenue mix */}
        <div className={cn('bg-white/80 border border-amber-200/70 rounded-xl p-3', !compact && 'lg:col-span-4')}>
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>Revenue Mix</span>
            <span>{mixScope === 'today' ? 'Today' : 'All billed history'}</span>
          </div>
          <div
            className="mt-2 h-2.5 w-full rounded-full overflow-hidden bg-slate-100 flex"
            role="img"
            aria-label={`Wholesale ${mix.wholesalePct}%, Retail ${mix.retailPct}%`}
          >
            <div className="h-full bg-emerald-600" style={{ width: `${mix.wholesalePct}%` }} />
            <div className="h-full bg-amber-500" style={{ width: `${mix.retailPct}%` }} />
          </div>
          <div className="mt-2 flex items-start justify-between gap-2 text-[11px] font-semibold">
            <div>
              <span className="block text-emerald-700">Wholesale {mix.wholesalePct}%</span>
              <span className="text-slate-500 font-medium">{formatLKR(mix.wholesale)}</span>
            </div>
            <div className="text-right">
              <span className="block text-amber-700">Retail {mix.retailPct}%</span>
              <span className="text-slate-500 font-medium">{formatLKR(mix.retail)}</span>
            </div>
          </div>
        </div>

        {/* Restock suggestions */}
        <div className={cn(!compact && 'lg:col-span-8')}>
          {shown.length === 0 ? (
            <div className="h-full bg-white/80 border border-emerald-200 rounded-xl p-3 text-[11px] font-semibold text-emerald-700 flex items-center">
              Stock cover is healthy — no reorders suggested right now.
            </div>
          ) : (
            <ul className={cn('grid gap-2', compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
              {shown.map((s) => (
                <li key={s.watch.id} className="bg-white/90 border border-amber-200/70 rounded-xl px-3 py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {s.watch.brand} {s.watch.model}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      <span className="font-mono">{s.watch.sku}</span> • {s.watch.stock} left • {coverLabel(s.daysOfCover)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={cn('inline-block px-1.5 py-px rounded-full border text-[9px] font-extrabold tracking-wider', URGENCY_STYLE[s.urgency])}>{s.urgency}</span>
                    <p className="text-[11px] font-extrabold text-amber-800 mt-0.5">Reorder +{s.suggestedReorderQty}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
